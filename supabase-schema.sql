-- ============================================================================
-- SÖGA COMICS - ESQUEMA COMPLETO DO BANCO DE DADOS SUPABASE (SQL DDL & RLS)
-- Compatível com o App do Leitor e Painel Editorial Externo
-- ============================================================================

-- Habilitar extensões necessárias
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. TABELA DE PERFIS PÚBLICOS DE USUÁRIOS
-- ============================================================================
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  username text unique not null,
  full_name text not null,
  avatar_url text,
  banner_url text,
  bio text,
  referred_by uuid references public.profiles(id),
  
  constraint username_length check (char_length(username) >= 3 and char_length(username) <= 20),
  constraint username_format check (username ~* '^[a-zA-Z0-9_]+$')
);

-- ============================================================================
-- 2. TABELA DE OBRAS / SÉRIES (QUADRINHOS, MANGÁS, MANHWAS, WEBTOONS)
-- Gerenciada pelo Painel Editorial Externo e consumida pelo App do Leitor
-- ============================================================================
create table if not exists public.series (
  id text primary key,
  title text not null,
  slug text unique,
  synopsis text not null default '',
  author text not null default '',
  artist text,
  type text not null default 'MANGA' check (type in ('MANGA', 'MANHWA', 'COMIC', 'WEBTOON')),
  status text not null default 'ONGOING' check (status in ('ONGOING', 'COMPLETED', 'HIATUS')),
  cover_url text not null,
  banner_url text,
  genres text[] not null default '{}',
  year integer default 2026,
  views_total bigint default 0,
  readers_count integer default 0,
  rating_avg numeric(3, 2) default 5.00,
  rating_count integer default 0,
  chapters_count integer default 0,
  editorial_notes text,
  publication_status text default 'PUBLISHED' check (publication_status in ('PUBLISHED', 'DRAFT', 'ARCHIVED')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ============================================================================
-- 3. TABELA DE CAPÍTULOS
-- ============================================================================
create table if not exists public.chapters (
  id text primary key,
  series_id text references public.series(id) on delete cascade not null,
  number numeric(6, 1) not null,
  title text default '',
  volume integer,
  cover_url text,
  page_count integer default 0,
  pages jsonb default '[]'::jsonb, -- Array de { page_number: number, image_url: string }
  status text default 'PUBLISHED' check (status in ('PUBLISHED', 'DRAFT', 'SCHEDULED')),
  views_count integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  published_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(series_id, number)
);

-- ============================================================================
-- 4. TABELA DE HISTÓRICO DE LEITURA DO LEITOR
-- ============================================================================
create table if not exists public.reading_history (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  comic_id text not null,
  chapter_id text not null,
  progress_percentage integer default 0 check (progress_percentage >= 0 and progress_percentage <= 100),
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(user_id, comic_id, chapter_id)
);

-- ============================================================================
-- 5. TABELA DE MARCAS & CONQUISTAS DO USUÁRIO (BADGES)
-- ============================================================================
create table if not exists public.user_badges (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  badge_id text not null,
  unlocked_at timestamp with time zone default timezone('utc'::text, now()) not null,
  is_pinned boolean default false,
  unique(user_id, badge_id)
);

-- ============================================================================
-- 6. TABELA DE BIBLIOTECA (FAVORITOS DO LEITOR)
-- ============================================================================
create table if not exists public.user_library (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  comic_id text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(user_id, comic_id)
);

-- ============================================================================
-- 7. TABELA DE COMENTÁRIOS DA COMUNIDADE
-- ============================================================================
create table if not exists public.comments (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  comic_id text not null,
  chapter_id text,
  content text not null,
  likes_count integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ============================================================================
-- 8. TABELA DE AVALIAÇÕES (NOTAS DE 1 A 5 ESTRELAS)
-- ============================================================================
create table if not exists public.ratings (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  comic_id text not null,
  score integer not null check (score >= 1 and score <= 5),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(user_id, comic_id)
);

-- ============================================================================
-- 9. TABELA DE SUGESTÕES E IDEIAS DA COMUNIDADE
-- ============================================================================
create table if not exists public.suggestions (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  description text not null,
  category text not null default 'FEATURE',
  status text not null default 'OPEN' check (status in ('OPEN', 'IN_REVIEW', 'PLANNED', 'COMPLETED', 'DECLINED')),
  official_response text,
  votes_count integer default 0,
  is_pinned boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ============================================================================
-- 10. SEGURANÇA EM NÍVEL DE LINHA (ROW LEVEL SECURITY - RLS)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.series enable row level security;
alter table public.chapters enable row level security;
alter table public.reading_history enable row level security;
alter table public.user_badges enable row level security;
alter table public.user_library enable row level security;
alter table public.comments enable row level security;
alter table public.ratings enable row level security;
alter table public.suggestions enable row level security;

-- Políticas para Profiles
create policy "Perfis são visíveis publicamente" on public.profiles for select using (true);
create policy "Usuários podem atualizar o próprio perfil" on public.profiles for update using (auth.uid() = id);
create policy "Usuários podem inserir o próprio perfil no cadastro" on public.profiles for insert with check (auth.uid() = id);

-- Políticas para Séries & Capítulos (Leitura pública, edição via painel autenticado ou service role)
create policy "Obras publicadas são visíveis publicamente" on public.series for select using (true);
create policy "Capítulos publicados são visíveis publicamente" on public.chapters for select using (true);
create policy "Painel editorial pode inserir séries" on public.series for insert with check (auth.role() = 'authenticated');
create policy "Painel editorial pode atualizar séries" on public.series for update using (auth.role() = 'authenticated');
create policy "Painel editorial pode excluir séries" on public.series for delete using (auth.role() = 'authenticated');
create policy "Painel editorial pode inserir capítulos" on public.chapters for insert with check (auth.role() = 'authenticated');
create policy "Painel editorial pode atualizar capítulos" on public.chapters for update using (auth.role() = 'authenticated');
create policy "Painel editorial pode excluir capítulos" on public.chapters for delete using (auth.role() = 'authenticated');

-- Políticas para Leitura & Progresso
create policy "Histórico acessível apenas pelo dono" on public.reading_history for all using (auth.uid() = user_id);

-- Políticas para Badges
create policy "Badges são visíveis publicamente" on public.user_badges for select using (true);
create policy "Badges podem ser inseridos e fixados pelo dono" on public.user_badges for all using (auth.uid() = user_id);

-- Políticas para Biblioteca de Favoritos
create policy "Biblioteca privada do usuário" on public.user_library for all using (auth.uid() = user_id);

-- Políticas para Comentários
create policy "Comentários públicos para leitura" on public.comments for select using (true);
create policy "Apenas usuários autenticados comentam" on public.comments for insert with check (auth.uid() = user_id);
create policy "Usuários podem excluir seus próprios comentários" on public.comments for delete using (auth.uid() = user_id);

-- Políticas para Avaliações
create policy "Avaliações públicas para leitura" on public.ratings for select using (true);
create policy "Apenas usuários autenticados avaliam" on public.ratings for insert with check (auth.uid() = user_id);
create policy "Usuários podem atualizar sua própria avaliação" on public.ratings for update using (auth.uid() = user_id);

-- Políticas para Sugestões
create policy "Sugestões são públicas para visualização" on public.suggestions for select using (true);
create policy "Usuários autenticados podem enviar sugestões" on public.suggestions for insert with check (auth.uid() = user_id);
create policy "Equipe editorial pode atualizar sugestões e respostas" on public.suggestions for update using (auth.role() = 'authenticated');

-- ============================================================================
-- 11. HABILITAR SINCRONIZAÇÃO EM TEMPO REAL (SUPABASE REALTIME)
-- Permite que novas obras e capítulos lançados no painel apareçam instantaneamente
-- ============================================================================
alter publication supabase_realtime add table public.series;
alter publication supabase_realtime add table public.chapters;
alter publication supabase_realtime add table public.comments;
alter publication supabase_realtime add table public.ratings;
alter publication supabase_realtime add table public.user_library;
alter publication supabase_realtime add table public.reading_history;
alter publication supabase_realtime add table public.user_badges;
alter publication supabase_realtime add table public.suggestions;

-- ============================================================================
-- 12. STORAGE BUCKET CONFIGURATION (CAPAS E PÁGINAS)
-- ============================================================================
insert into storage.buckets (id, name, public) 
values ('comic-pages', 'comic-pages', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public) 
values ('series-covers', 'series-covers', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public) 
values ('user-avatars', 'user-avatars', true)
on conflict (id) do nothing;
