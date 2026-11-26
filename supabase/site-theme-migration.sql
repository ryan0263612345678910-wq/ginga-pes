-- Ginga PES: configurações visuais editáveis pelo painel administrativo
create table if not exists public.site_theme (
  id integer primary key check (id = 1),
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.site_theme enable row level security;
insert into public.site_theme (id,settings)
values (1,'{"background":"#070d12","panel":"#101b22","text":"#f4fbfc","muted":"#a9bec4","primary":"#087f9b","accent":"#00c7d9","displayFont":"Arial Black","bodyFont":"Arial","radius":10,"sectionSpace":76,"headerHeight":82,"contentWidth":1320,"logoMaxWidth":320}'::jsonb)
on conflict (id) do nothing;
