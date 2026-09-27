import { FileValidationResult, FileValidatorOptions, UploadFormat } from '../types';

/**
 * FileValidator — Utilitário de validação de integridade pré-upload da plataforma SÖGA.
 * Verifica extensões válidas, MIME types, limites rígidos de tamanho e integridade estrutural.
 */

const DEFAULT_MAX_SIZE_MB = 250;
const DEFAULT_WARNING_SIZE_MB = 100;

// Mapeamento de formatos aceitos e seus MIME types padrão e variantes permitidas pelos navegadores
const FORMAT_RULES: Record<UploadFormat, {
  extensions: string[];
  mimeTypes: string[];
  description: string;
  isArchive: boolean;
}> = {
  PDF: {
    extensions: ['pdf'],
    mimeTypes: ['application/pdf'],
    description: 'Documento PDF com páginas diagramadas',
    isArchive: false,
  },
  CBZ: {
    extensions: ['cbz'],
    mimeTypes: [
      'application/x-cbz',
      'application/vnd.comicbook+zip',
      'application/zip',
      'application/x-zip-compressed',
      'application/octet-stream',
    ],
    description: 'Comic Book ZIP (Pacote de imagens comprimidas)',
    isArchive: true,
  },
  CBR: {
    extensions: ['cbr'],
    mimeTypes: [
      'application/x-cbr',
      'application/vnd.comicbook-rar',
      'application/x-rar-compressed',
      'application/vnd.rar',
      'application/octet-stream',
    ],
    description: 'Comic Book RAR (Pacote de páginas comprimidas)',
    isArchive: true,
  },
  CB7: {
    extensions: ['cb7'],
    mimeTypes: [
      'application/x-cb7',
      'application/x-7z-compressed',
      'application/octet-stream',
    ],
    description: 'Comic Book 7-Zip (Alta taxa de compressão)',
    isArchive: true,
  },
  EPUB: {
    extensions: ['epub'],
    mimeTypes: [
      'application/epub+zip',
      'application/zip',
      'application/octet-stream',
    ],
    description: 'Livro digital reflowable/fixed-layout',
    isArchive: true,
  },
  ZIP: {
    extensions: ['zip'],
    mimeTypes: [
      'application/zip',
      'application/x-zip-compressed',
      'multipart/x-zip',
      'application/octet-stream',
    ],
    description: 'Arquivo ZIP contendo pasta de imagens sequenciais',
    isArchive: true,
  },
  IMAGES: {
    extensions: ['webp', 'jpg', 'jpeg', 'png', 'avif'],
    mimeTypes: [
      'image/webp',
      'image/jpeg',
      'image/png',
      'image/avif',
    ],
    description: 'Imagens brutas individuais',
    isArchive: false,
  },
};

export class FileValidator {
  /**
   * Formata bytes para string legível (ex: 42.5 MB)
   */
  public static formatBytes(bytes: number, decimals: number = 1): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
  }

  /**
   * Extrai informações inteligentes do nome do arquivo (ex: número de capítulo, volume e título limpo)
   */
  public static parseFilenameMetadata(filename: string): {
    cleanName: string;
    extension: string;
    suggestedChapterNumber?: number;
    suggestedVolume?: number;
    suggestedTitle?: string;
  } {
    const parts = filename.split('.');
    const extension = parts.length > 1 ? parts.pop()!.toLowerCase() : '';
    const baseName = parts.join('.');

    let suggestedChapterNumber: number | undefined;
    let suggestedVolume: number | undefined;
    let suggestedTitle: string | undefined;

    // Regex para detectar capítulos: ch-02, cap. 03, c04, capitulo 5, episode 6
    const chapterMatch = baseName.match(/(?:cap[ií]tulo|cap|chap|ch|c|ep|episodio)[._\s-]*(\d+(?:\.\d+)?)/i);
    if (chapterMatch && chapterMatch[1]) {
      suggestedChapterNumber = parseFloat(chapterMatch[1]);
    }

    // Regex para detectar volume: vol 1, v2, volume 3
    const volMatch = baseName.match(/(?:volume|vol|v)[._\s-]*(\d+)/i);
    if (volMatch && volMatch[1]) {
      suggestedVolume = parseInt(volMatch[1], 10);
    }

    // Tentar extrair título limpo após traço ou separador
    if (baseName.includes(' - ')) {
      const segments = baseName.split(' - ');
      if (segments.length >= 2) {
        suggestedTitle = segments[segments.length - 1].replace(/[_\-\.]+/g, ' ').trim();
      }
    } else if (suggestedChapterNumber) {
      suggestedTitle = `Capítulo ${suggestedChapterNumber}`;
    }

    const cleanName = baseName.replace(/[_\.]+/g, ' ').trim();

    return {
      cleanName,
      extension,
      suggestedChapterNumber,
      suggestedVolume,
      suggestedTitle,
    };
  }

  /**
   * Valida um arquivo em relação a extensão, MIME type, limites de tamanho e sanitização
   */
  public static validate(
    file: { name: string; size: number; type?: string },
    options?: FileValidatorOptions
  ): FileValidationResult {
    const maxSizeMB = options?.maxSizeMB ?? DEFAULT_MAX_SIZE_MB;
    const warningSizeMB = options?.warningSizeMB ?? DEFAULT_WARNING_SIZE_MB;
    const maxSizeBytes = maxSizeMB * 1024 * 1024;
    const warningSizeBytes = warningSizeMB * 1024 * 1024;

    const errors: string[] = [];
    const warnings: string[] = [];

    const meta = this.parseFilenameMetadata(file.name);
    const ext = meta.extension;
    const mimeType = file.type || 'application/octet-stream';
    const sizeInBytes = file.size;
    const formattedSize = this.formatBytes(sizeInBytes);

    // 1. Verificação de Tamanho Mínimo (Arquivo Vazio)
    if (sizeInBytes <= 0) {
      errors.push('O arquivo selecionado está vazio (0 bytes) ou corrompido.');
    }

    // 2. Verificação de Tamanho Máximo
    if (sizeInBytes > maxSizeBytes) {
      errors.push(
        `O arquivo excede o limite estrito de ${maxSizeMB} MB para ingestão direta (Tamanho atual: ${formattedSize}).`
      );
    } else if (sizeInBytes > warningSizeBytes) {
      warnings.push(
        `O arquivo é relativamente grande (${formattedSize}). A etapa de extração e conversão para WebP pode demorar alguns segundos a mais.`
      );
    }

    // 3. Detecção de Formato
    let detectedFormat: UploadFormat | null = null;
    let formatSpec: typeof FORMAT_RULES[UploadFormat] | null = null;

    for (const [key, rule] of Object.entries(FORMAT_RULES) as [UploadFormat, typeof FORMAT_RULES[UploadFormat]][]) {
      if (rule.extensions.includes(ext)) {
        detectedFormat = key;
        formatSpec = rule;
        break;
      }
    }

    // 4. Verificação de Extensão
    if (!detectedFormat || !formatSpec) {
      errors.push(
        `Extensão ".${ext || 'desconhecida'}" não suportada. Use PDF, CBZ, CBR, CB7, EPUB ou ZIP.`
      );
    } else {
      // 5. Verificação de MIME Type
      const isMimeRecognized = formatSpec.mimeTypes.includes(mimeType.toLowerCase());
      if (!isMimeRecognized && mimeType !== '' && mimeType !== 'application/octet-stream') {
        warnings.push(
          `MIME Type incomum detectado (${mimeType}) para um arquivo .${ext}. O pipeline tentará a leitura por assinatura de bytes.`
        );
      }
    }

    // 6. Sanitização de nome de arquivo
    if (file.name.includes('/') || file.name.includes('\\') || file.name.includes('..')) {
      errors.push('O nome do arquivo contém caracteres ilegais ou tentativas de navegação de diretório.');
    }

    const isValid = errors.length === 0;
    const hasWarnings = warnings.length > 0;

    return {
      isValid,
      hasWarnings,
      errors,
      warnings,
      detectedFormat,
      mimeType,
      sizeInBytes,
      formattedSize,
      metadata: {
        cleanName: meta.cleanName,
        extension: ext,
        isArchive: formatSpec?.isArchive ?? false,
        suggestedChapterNumber: meta.suggestedChapterNumber,
        suggestedTitle: meta.suggestedTitle,
        suggestedVolume: meta.suggestedVolume,
        estimatedPageCount: detectedFormat === 'PDF' ? 24 : 18,
      },
    };
  }
}
