-- Ginga PES: configurações visuais editáveis pelo painel administrativo
create table if not exists public.site_theme (
  id integer primary key check (id = 1),
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.site_theme enable row level security;
insert into public.site_theme (id,settings)
values (1,'{"background":"#090b0f","panel":"#11151b","text":"#f3f5f7","muted":"#a5abb4","primary":"#1769d2","accent":"#4b91e8","displayFont":"Impact","bodyFont":"Arial","radius":8,"sectionSpace":72,"headerHeight":76,"contentWidth":1280,"logoMaxWidth":250}'::jsonb)
on conflict (id) do nothing;
