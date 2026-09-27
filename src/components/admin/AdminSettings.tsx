import React, { useState } from 'react';
import { 
  Sliders, 
  Shield, 
  Database, 
  Copy, 
  Check, 
  Save, 
  Key, 
  Cpu, 
  FileCode,
  Download
} from 'lucide-react';
import { sogaStorage } from '../../services/storage';
import { SogaButton } from '../ui/SogaButton';
import { SogaBadge } from '../ui/SogaBadge';

export const AdminSettings: React.FC = () => {
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);

  // Settings states
  const [flags, setFlags] = useState({
    enable_mobile_screen_security: true,
    enable_public_registration: true,
    enable_community_suggestions: true,
    enable_spoiler_blur_by_default: true,
    enable_comments_auto_moderation: true,
    allow_offline_encrypted_downloads: true,
    maintenance_mode: false,
  });

  const [platformConfig, setPlatformConfig] = useState({
    platform_name: 'SÖGA Publishing Network',
    apk_version_min: '2.4.0',
    apk_version_latest: '2.4.1',
    apk_build_number: 118,
    max_upload_size_mb: 250,
    supported_formats: 'PDF, CBZ, CBR, CB7, EPUB, ZIP',
  });

  const handleToggleFlag = (key: keyof typeof flags) => {
    setFlags({ ...flags, [key]: !flags[key] });
    setSaved(false);
  };

  const handleSave = () => {
    sogaStorage.logAudit({
      action: 'UPDATE_SYSTEM_SETTINGS',
      entity_type: 'SETTINGS',
      entity_id: 'GLOBAL_CONFIG',
      entity_name: 'Configurações Globais & Feature Flags',
      after_data: { flags, platformConfig },
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const supabaseSqlSchema = `-- ==============================================================================
-- SÖGA PUBLISHING NETWORK - SUPABASE POSTGRESQL PRODUCTION DDL & RLS SCHEMA
-- Conforme especificação técnica completa (Módulo Administrativo & Reader Engine)
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- 2. ENUM TYPES
CREATE TYPE user_role AS ENUM ('SUPER_ADMIN', 'EDITOR', 'MODERATOR', 'ANALYST', 'USER');
CREATE TYPE user_status AS ENUM ('ACTIVE', 'INACTIVE', 'BLOCKED', 'SUSPENDED');
CREATE TYPE series_type AS ENUM ('MANGA', 'MANHWA', 'MANHUA', 'WEBTOON', 'HQ', 'COMIC', 'GRAPHIC_NOVEL', 'OTHER');
CREATE TYPE series_status AS ENUM ('ONGOING', 'COMPLETED', 'HIATUS', 'CANCELLED');
CREATE TYPE publication_status AS ENUM ('DRAFT', 'SCHEDULED', 'PUBLISHED', 'HIDDEN', 'ARCHIVED');
CREATE TYPE reading_direction AS ENUM ('RTL', 'LTR', 'VERTICAL', 'AUTO');
CREATE TYPE reader_mode AS ENUM ('PAGE', 'DOUBLE_PAGE', 'VERTICAL', 'WEBTOON', 'AUTO');

-- 3. PROFILES / USERS TABLE
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  avatar_url TEXT,
  role user_role DEFAULT 'USER' NOT NULL,
  status user_status DEFAULT 'ACTIVE' NOT NULL,
  blocked_reason TEXT,
  platform TEXT DEFAULT 'Web',
  app_version TEXT DEFAULT '2.4.1',
  chapters_read_count INTEGER DEFAULT 0,
  series_started_count INTEGER DEFAULT 0,
  series_completed_count INTEGER DEFAULT 0,
  last_seen_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- 4. SERIES (OBRAS) TABLE
CREATE TABLE IF NOT EXISTS public.series (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  alternative_titles TEXT[] DEFAULT '{}',
  description TEXT,
  cover_url TEXT NOT NULL,
  type series_type DEFAULT 'MANGA' NOT NULL,
  genres TEXT[] DEFAULT '{}',
  tags TEXT[] DEFAULT '{}',
  author TEXT NOT NULL,
  artist TEXT NOT NULL,
  status series_status DEFAULT 'ONGOING' NOT NULL,
  publication_status publication_status DEFAULT 'PUBLISHED' NOT NULL,
  age_rating TEXT DEFAULT '14+',
  reading_direction reading_direction DEFAULT 'RTL' NOT NULL,
  reader_mode reader_mode DEFAULT 'PAGE' NOT NULL,
  year INTEGER DEFAULT 2024,
  publication_date DATE DEFAULT CURRENT_DATE,
  rating_avg NUMERIC(3,2) DEFAULT 5.00,
  rating_count INTEGER DEFAULT 0,
  readers_count INTEGER DEFAULT 0,
  active_readers_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- 5. CHAPTERS (CAPÍTULOS) TABLE
CREATE TABLE IF NOT EXISTS public.chapters (
  id TEXT PRIMARY KEY,
  series_id TEXT REFERENCES public.series(id) ON DELETE CASCADE NOT NULL,
  number NUMERIC(6,1) NOT NULL,
  title TEXT NOT NULL,
  page_count INTEGER NOT NULL DEFAULT 0,
  pages JSONB NOT NULL DEFAULT '[]', -- Array de {page_number, image_url, width, height}
  status publication_status DEFAULT 'PUBLISHED' NOT NULL,
  scheduled_for TIMESTAMPTZ,
  published_at TIMESTAMPTZ DEFAULT now(),
  views_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE(series_id, number)
);

-- 6. READING PROGRESS TABLE
CREATE TABLE IF NOT EXISTS public.reading_progress (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  series_id TEXT REFERENCES public.series(id) ON DELETE CASCADE NOT NULL,
  chapter_id TEXT REFERENCES public.chapters(id) ON DELETE CASCADE NOT NULL,
  page INTEGER NOT NULL DEFAULT 1,
  percentage INTEGER NOT NULL DEFAULT 0,
  completed BOOLEAN DEFAULT false,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE(user_id, series_id, chapter_id)
);

-- 7. AUDIT LOGS TABLE
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  admin_id UUID REFERENCES public.profiles(id) NOT NULL,
  admin_name TEXT NOT NULL,
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  details JSONB,
  ip_address_hash TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- 8. ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE public.series ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reading_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Leitores comuns só veem obras e capítulos com status 'PUBLISHED'
CREATE POLICY "Public read published series" ON public.series
  FOR SELECT USING (publication_status = 'PUBLISHED' OR auth.jwt()->>'role' IN ('SUPER_ADMIN', 'EDITOR'));

CREATE POLICY "Public read published chapters" ON public.chapters
  FOR SELECT USING (status = 'PUBLISHED' OR auth.jwt()->>'role' IN ('SUPER_ADMIN', 'EDITOR'));

-- Somente Super Admins e Moderadores têm acesso a audit_logs
CREATE POLICY "Admins read audit logs" ON public.audit_logs
  FOR ALL USING (auth.jwt()->>'role' IN ('SUPER_ADMIN', 'MODERATOR'));
`;

  const copySql = () => {
    navigator.clipboard.writeText(supabaseSqlSchema);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="space-y-8 font-sans text-xs sm:text-sm">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-4">
        <div>
          <h2 className="font-serif text-xl sm:text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
            Configurações da Plataforma & Feature Flags
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Definições operacionais, políticas de segurança do leitor e esquema de dados Supabase.
          </p>
        </div>

        <SogaButton
          onClick={handleSave}
          variant="primary"
          size="sm"
          icon={saved ? <Check size={14} /> : <Save size={14} />}
        >
          {saved ? 'Alterações Salvas!' : 'Salvar Configurações'}
        </SogaButton>
      </div>

      {/* Feature Flags (Section 34) */}
      <div className="p-5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 space-y-4">
        <h3 className="font-serif text-base font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
          <Sliders size={16} className="text-neutral-500" />
          Feature Flags Operacionais
        </h3>

        <div className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
          {[
            {
              key: 'enable_mobile_screen_security',
              label: 'Proteção de Captura de Tela (FLAG_SECURE no Android)',
              desc: 'Impede prints e gravações de tela no aplicativo nativo para mitigar pirataria.',
            },
            {
              key: 'enable_spoiler_blur_by_default',
              label: 'Desfoque de Spoiler Obrigatório',
              desc: 'Comentários marcados com spoiler exigem clique intencional para revelação.',
            },
            {
              key: 'enable_community_suggestions',
              label: 'Módulo de Sugestões e Votação Aberto aos Leitores',
              desc: 'Permite que leitores enviem ideias e votem nas funcionalidades desejadas.',
            },
            {
              key: 'allow_offline_encrypted_downloads',
              label: 'Download Offline Criptografado no APK',
              desc: 'Permite leitura local com chunks criptografados vinculados à conta do usuário.',
            },
            {
              key: 'enable_public_registration',
              label: 'Cadastro Público de Novos Leitores',
              desc: 'Permite criação autônoma de novas contas via Supabase Auth.',
            },
            {
              key: 'maintenance_mode',
              label: 'Modo Manutenção Geral',
              desc: 'Exibe tela de aviso editorial em clientes web e mobile temporariamente.',
            },
          ].map((item) => (
            <div key={item.key} className="py-3 flex items-center justify-between gap-4">
              <div>
                <strong className="block text-neutral-900 dark:text-neutral-100">
                  {item.label}
                </strong>
                <span className="text-neutral-500 text-[11px]">{item.desc}</span>
              </div>
              <button
                onClick={() => handleToggleFlag(item.key as any)}
                className={`w-11 h-6 rounded-full transition-colors relative flex-shrink-0 ${
                  (flags as any)[item.key]
                    ? 'bg-neutral-900 dark:bg-white'
                    : 'bg-neutral-200 dark:bg-neutral-700'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white dark:bg-neutral-900 absolute top-1 transition-transform ${
                    (flags as any)[item.key] ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Supabase Schema DDL Exporter */}
      <div className="p-5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Database size={16} className="text-emerald-500" />
            <h3 className="font-serif text-base font-semibold text-neutral-900 dark:text-neutral-100">
              Esquema DDL do Banco de Dados (Supabase / PostgreSQL 16)
            </h3>
          </div>
          <SogaButton
            onClick={copySql}
            variant="outline"
            size="sm"
            icon={copied ? <Check size={13} /> : <Copy size={13} />}
          >
            {copied ? 'Copiado para a Área de Transferência!' : 'Copiar SQL Completo'}
          </SogaButton>
        </div>

        <p className="text-xs text-neutral-500">
          Schema DDL rigoroso pronto para execução direta no SQL Editor do Supabase com tabelas, chaves estrangeiras, enums e políticas de RLS.
        </p>

        <div className="relative">
          <pre className="p-4 rounded-lg bg-neutral-950 text-neutral-200 font-mono text-[11px] overflow-x-auto max-h-64 select-all">
            {supabaseSqlSchema}
          </pre>
        </div>
      </div>
    </div>
  );
};
