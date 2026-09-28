export interface Badge {
  id: string;
  title: string;
  description: string;
  category: 'LEITURA' | 'ENGAJAMENTO' | 'SOCIAL' | 'FIDELIDADE' | 'SECRETA';
  rarity: 'COMUM' | 'RARO' | 'ÉPICO' | 'LENDÁRIO';
  icon: string; // Nome do ícone Lucide-React
  maxProgress: number;
  isSecret?: boolean;
}

export interface UserBadgeProgress {
  badgeId: string;
  currentProgress: number;
  unlocked: boolean;
  unlockedAt?: string;
  isPinned?: boolean;
}

export const SOGA_BADGES: Badge[] = [
  // --- LEITURA & MARATONAS ---
  {
    id: 'primeira_pagina',
    title: 'Primeira Página',
    description: 'Ler o 1º capítulo de qualquer obra.',
    category: 'LEITURA',
    rarity: 'COMUM',
    icon: 'BookOpen',
    maxProgress: 1,
  },
  {
    id: 'maratonista_express',
    title: 'Maratonista Express',
    description: 'Ler 10 capítulos em menos de 24 horas.',
    category: 'LEITURA',
    rarity: 'RARO',
    icon: 'Clock',
    maxProgress: 10,
  },
  {
    id: 'centenario',
    title: 'Centenário',
    description: 'Alcançar 100 capítulos lidos.',
    category: 'LEITURA',
    rarity: 'RARO',
    icon: 'Award',
    maxProgress: 100,
  },
  {
    id: 'mestre_paginas',
    title: 'Mestre das Páginas',
    description: 'Alcançar 1.000 capítulos lidos.',
    category: 'LEITURA',
    rarity: 'ÉPICO',
    icon: 'Trophy',
    maxProgress: 1000,
  },
  {
    id: 'lenda_viva',
    title: 'A Lenda Viva',
    description: 'Alcançar 10.000 capítulos lidos.',
    category: 'LEITURA',
    rarity: 'LENDÁRIO',
    icon: 'Crown',
    maxProgress: 10000,
  },
  {
    id: 'coruja_madrugada',
    title: 'Coruja da Madrugada',
    description: 'Ler 5 capítulos entre 01:00 e 05:00 da manhã.',
    category: 'LEITURA',
    rarity: 'RARO',
    icon: 'Moon',
    maxProgress: 5,
  },
  {
    id: 'deus_velocidade',
    title: 'Deus da Velocidade',
    description: 'Ler 100 capítulos em menos de 48 horas.',
    category: 'LEITURA',
    rarity: 'ÉPICO',
    icon: 'Compass',
    maxProgress: 100,
  },

  // --- ENGAJAMENTO & SOCIAL ---
  {
    id: 'primeira_voz',
    title: 'Primeira Voz',
    description: 'Fazer o 1º comentário em qualquer capítulo.',
    category: 'ENGAJAMENTO',
    rarity: 'COMUM',
    icon: 'MessageSquare',
    maxProgress: 1,
  },
  {
    id: 'debatedor_elite',
    title: 'Debatedor de Elite',
    description: 'Comentar em 50 capítulos diferentes.',
    category: 'ENGAJAMENTO',
    rarity: 'RARO',
    icon: 'Users',
    maxProgress: 50,
  },
  {
    id: 'critico_reino',
    title: 'Crítico do Reino',
    description: 'Avaliar (dar nota com estrelas) 20 obras.',
    category: 'SOCIAL',
    rarity: 'RARO',
    icon: 'Star',
    maxProgress: 20,
  },
  {
    id: 'guardiao_acervo',
    title: 'Guardião do Acervo',
    description: 'Salvar 10 obras na Biblioteca de Favoritos.',
    category: 'SOCIAL',
    rarity: 'COMUM',
    icon: 'Bookmark',
    maxProgress: 10,
  },
  {
    id: 'opiniao_aprovada',
    title: 'Opinião Aprovada',
    description: 'Receber 20 curtidas nos seus comentários.',
    category: 'SOCIAL',
    rarity: 'ÉPICO',
    icon: 'Heart',
    maxProgress: 20,
  },

  // --- FIDELIDADE & RETENÇÃO ---
  {
    id: 'embaixador_soga',
    title: 'Embaixador SÖGA',
    description: 'Indicar 1 amigo que concluiu o cadastro e confirmou e-mail.',
    category: 'FIDELIDADE',
    rarity: 'RARO',
    icon: 'Globe2',
    maxProgress: 1,
  },
  {
    id: 'lider_guilda',
    title: 'Líder da Guilda',
    description: 'Indicar 10 amigos com e-mails confirmados.',
    category: 'FIDELIDADE',
    rarity: 'ÉPICO',
    icon: 'ShieldCheck',
    maxProgress: 10,
  },
  {
    id: 'sequencia_7d',
    title: 'Hábito de Leitura',
    description: 'Manter sequência diária de leitura por 7 dias seguidos.',
    category: 'FIDELIDADE',
    rarity: 'RARO',
    icon: 'Calendar',
    maxProgress: 7,
  },
  {
    id: 'imparavel_365d',
    title: 'Aço Inquebrável',
    description: 'Manter sequência de leitura diária por 365 dias.',
    category: 'FIDELIDADE',
    rarity: 'LENDÁRIO',
    icon: 'Shield',
    maxProgress: 365,
  },

  // --- CONQUISTAS SECRETAS ---
  {
    id: 'secreta_primeiro_fila',
    title: 'O Primeiro da Fila',
    description: 'Comentar em um capítulo nas primeiras 2 horas após o lançamento.',
    category: 'SECRETA',
    rarity: 'ÉPICO',
    icon: 'Clock',
    maxProgress: 1,
    isSecret: true,
  },
  {
    id: 'secreta_meia_noite',
    title: 'Navegador das Sombras',
    description: 'Salvar uma obra de Mistério/Sobrenatural exatamente à meia-noite (00:00).',
    category: 'SECRETA',
    rarity: 'RARO',
    icon: 'Moon',
    maxProgress: 1,
    isSecret: true,
  },
  {
    id: 'secreta_fidelidade',
    title: 'Relendo a História',
    description: 'Reler o mesmo capítulo 3 vezes.',
    category: 'SECRETA',
    rarity: 'COMUM',
    icon: 'BookOpen',
    maxProgress: 3,
    isSecret: true,
  },
];

export interface ReaderAchievementStats {
  chaptersReadCount: number;
  consecutiveReadingDays: number;
  commentsCount: number;
  ratingsCount: number;
  libraryItemsCount: number;
  confirmedReferralsCount: number;
  nightReadingCount: number; // Between 01:00 and 05:00
  fastReading24hCount: number;
  fastReading48hCount: number;
  commentLikesCount: number;
  isFirstInQueueComment?: boolean;
  isMidnightLibrarySave?: boolean;
  maxChapterReReads?: number;
}

/**
 * Calculates current progress and unlock status for a single badge given user stats
 */
export function verifyBadgeCriteria(badge: Badge, stats: ReaderAchievementStats): { currentProgress: number; unlocked: boolean } {
  let progress = 0;

  switch (badge.id) {
    case 'primeira_pagina':
      progress = Math.min(stats.chaptersReadCount, 1);
      break;
    case 'maratonista_express':
      progress = Math.min(stats.fastReading24hCount, 10);
      break;
    case 'centenario':
      progress = Math.min(stats.chaptersReadCount, 100);
      break;
    case 'mestre_paginas':
      progress = Math.min(stats.chaptersReadCount, 1000);
      break;
    case 'lenda_viva':
      progress = Math.min(stats.chaptersReadCount, 10000);
      break;
    case 'coruja_madrugada':
      progress = Math.min(stats.nightReadingCount, 5);
      break;
    case 'deus_velocidade':
      progress = Math.min(stats.fastReading48hCount, 100);
      break;
    case 'primeira_voz':
      progress = Math.min(stats.commentsCount, 1);
      break;
    case 'debatedor_elite':
      progress = Math.min(stats.commentsCount, 50);
      break;
    case 'critico_reino':
      progress = Math.min(stats.ratingsCount, 20);
      break;
    case 'guardiao_acervo':
      progress = Math.min(stats.libraryItemsCount, 10);
      break;
    case 'opiniao_aprovada':
      progress = Math.min(stats.commentLikesCount, 20);
      break;
    case 'embaixador_soga':
      progress = Math.min(stats.confirmedReferralsCount, 1);
      break;
    case 'lider_guilda':
      progress = Math.min(stats.confirmedReferralsCount, 10);
      break;
    case 'sequencia_7d':
      progress = Math.min(stats.consecutiveReadingDays, 7);
      break;
    case 'imparavel_365d':
      progress = Math.min(stats.consecutiveReadingDays, 365);
      break;
    case 'secreta_primeiro_fila':
      progress = stats.isFirstInQueueComment ? 1 : 0;
      break;
    case 'secreta_meia_noite':
      progress = stats.isMidnightLibrarySave ? 1 : 0;
      break;
    case 'secreta_fidelidade':
      progress = Math.min(stats.maxChapterReReads || 0, 3);
      break;
    default:
      progress = 0;
  }

  const unlocked = progress >= badge.maxProgress;
  return { currentProgress: progress, unlocked };
}

/**
 * Returns the locked badge with highest progress percentage toward completion
 */
export function getClosestAchievement(
  badgesWithProgress: { badge: Badge; progress: UserBadgeProgress }[]
): { badge: Badge; progress: UserBadgeProgress; percentage: number } | null {
  const locked = badgesWithProgress.filter((item) => !item.progress.unlocked);
  if (locked.length === 0) return null;

  const sorted = [...locked].sort((a, b) => {
    const pctA = a.badge.maxProgress > 0 ? a.progress.currentProgress / a.badge.maxProgress : 0;
    const pctB = b.badge.maxProgress > 0 ? b.progress.currentProgress / b.badge.maxProgress : 0;
    return pctB - pctA;
  });

  const best = sorted[0];
  const percentage = best.badge.maxProgress > 0
    ? Math.min(100, Math.round((best.progress.currentProgress / best.badge.maxProgress) * 100))
    : 0;

  return { ...best, percentage };
}

/**
 * Returns the most recent unlocked badges (up to limit, defaults to 3)
 */
export function getRecentUnlockedBadges(
  badgesWithProgress: { badge: Badge; progress: UserBadgeProgress }[],
  limit = 3
): { badge: Badge; progress: UserBadgeProgress }[] {
  const unlocked = badgesWithProgress.filter((item) => item.progress.unlocked);
  return unlocked.slice(0, limit);
}
