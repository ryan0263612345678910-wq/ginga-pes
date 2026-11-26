-- Atualizar o tema padrão do Ginga PES para branco, azul e preto
create table if not exists public.site_theme (
 id integer primary key check (id=1),
 settings jsonb not null default '{}'::jsonb,
 updated_at timestamptz not null default now()
);
alter table public.site_theme enable row level security;
insert into public.site_theme (id,settings) values (1,'{"background":"#ffffff","panel":"#f4f7fc","text":"#101828","muted":"#667085","primary":"#155eef","accent":"#111827","displayFont":"Arial Black","bodyFont":"Arial","radius":12,"sectionSpace":76,"headerHeight":82,"contentWidth":1320,"logoMaxWidth":320}'::jsonb)
on conflict (id) do update set settings=excluded.settings, updated_at=now();
