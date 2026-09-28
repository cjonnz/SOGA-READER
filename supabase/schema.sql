-- ========================================================
-- ESQUEMA DO BANCO DE DADOS SUPABASE - SÖGA COMICS
-- Tabelas, Extensões, Chaves Estrangeiras e Políticas RLS
-- ========================================================

-- Habilitar extensão para geração de UUID
create extension if not exists "uuid-ossp";

-- TABELA DE PERFIS PÚBLICOS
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

-- TABELA DE HISTÓRICO DE LEITURA
create table if not exists public.reading_history (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  comic_id text not null,
  chapter_id text not null,
  progress_percentage integer default 0,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(user_id, comic_id, chapter_id)
);

-- TABELA DE BADGES / MARCAS DO USUÁRIO
create table if not exists public.user_badges (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  badge_id text not null,
  unlocked_at timestamp with time zone default timezone('utc'::text, now()) not null,
  is_pinned boolean default false,
  unique(user_id, badge_id)
);

-- TABELA DE BIBLIOTECA (FAVORITOS)
create table if not exists public.user_library (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  comic_id text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(user_id, comic_id)
);

-- TABELA DE COMENTÁRIOS
create table if not exists public.comments (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  comic_id text not null,
  chapter_id text,
  content text not null,
  likes_count integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- TABELA DE AVALIAÇÕES (1 A 5 ESTRELAS)
create table if not exists public.ratings (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  comic_id text not null,
  score integer check (score >= 1 and score <= 5),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(user_id, comic_id)
);

-- ========================================================
-- CONFIGURAÇÃO DE SEGURANÇA NÍVEL DE LINHA (RLS)
-- ========================================================
alter table public.profiles enable row level security;
alter table public.reading_history enable row level security;
alter table public.user_badges enable row level security;
alter table public.user_library enable row level security;
alter table public.comments enable row level security;
alter table public.ratings enable row level security;

-- POLÍTICAS RLS PARA PERFIS
drop policy if exists "Perfis são visíveis publicamente" on public.profiles;
create policy "Perfis são visíveis publicamente" on public.profiles for select using (true);

drop policy if exists "Usuários podem atualizar o próprio perfil" on public.profiles;
create policy "Usuários podem atualizar o próprio perfil" on public.profiles for update using (auth.uid() = id);

drop policy if exists "Usuários podem inserir o próprio perfil" on public.profiles;
create policy "Usuários podem inserir o próprio perfil" on public.profiles for insert with check (auth.uid() = id);

-- POLÍTICAS RLS PARA HISTÓRICO DE LEITURA
drop policy if exists "Histórico acessível apenas pelo dono" on public.reading_history;
create policy "Histórico acessível apenas pelo dono" on public.reading_history 
  for all using (auth.uid() = user_id);

-- POLÍTICAS RLS PARA BADGES DO USUÁRIO
drop policy if exists "Badges são visíveis publicamente" on public.user_badges;
create policy "Badges são visíveis publicamente" on public.user_badges for select using (true);

drop policy if exists "Badges podem ser inseridos/editados pelo dono" on public.user_badges;
create policy "Badges podem ser inseridos/editados pelo dono" on public.user_badges 
  for all using (auth.uid() = user_id);

-- POLÍTICAS RLS PARA BIBLIOTECA
drop policy if exists "Biblioteca privada do usuário" on public.user_library;
create policy "Biblioteca privada do usuário" on public.user_library 
  for all using (auth.uid() = user_id);

-- POLÍTICAS RLS PARA COMENTÁRIOS
drop policy if exists "Comentários públicos para leitura" on public.comments;
create policy "Comentários públicos para leitura" on public.comments for select using (true);

drop policy if exists "Apenas usuários autenticados comentam" on public.comments;
create policy "Apenas usuários autenticados comentam" on public.comments 
  for insert with check (auth.uid() = user_id);

-- POLÍTICAS RLS PARA AVALIAÇÕES
drop policy if exists "Avaliações públicas para leitura" on public.ratings;
create policy "Avaliações públicas para leitura" on public.ratings for select using (true);

drop policy if exists "Apenas usuários autenticados avaliam" on public.ratings;
create policy "Apenas usuários autenticados avaliam" on public.ratings 
  for insert with check (auth.uid() = user_id);
