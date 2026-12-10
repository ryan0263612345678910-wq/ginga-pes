-- Ginga Patch 2K27: gerenciador de novidades, anúncios e atualizações.
create table if not exists public.site_content (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  summary text not null default '',
  content text not null,
  kind text not null default 'news' check (kind in ('news','announcement','update')),
  status text not null default 'draft' check (status in ('draft','published')),
  image_url text not null default '',
  link_url text not null default '',
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.site_content enable row level security;
-- Todas as operações passam pelas rotas server-side; não criar políticas públicas.
