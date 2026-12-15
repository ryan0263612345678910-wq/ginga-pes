-- Ginga Patch: tabela e permissões da loja
alter table public.products add column if not exists content text not null default '';
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  price numeric(10,2) not null default 0 check (price >= 0),
  image_url text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.products enable row level security;
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
drop policy if exists "Produtos ativos visíveis ao público" on public.products;
create policy "Produtos ativos visíveis ao público" on public.products for select to anon, authenticated using (active = true);
drop policy if exists "Admin pode visualizar todos os produtos" on public.products;
create policy "Admin pode visualizar todos os produtos" on public.products for select to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
drop policy if exists "Admin pode adicionar produtos" on public.products;
create policy "Admin pode adicionar produtos" on public.products for insert to authenticated with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
drop policy if exists "Admin pode editar produtos" on public.products;
create policy "Admin pode editar produtos" on public.products for update to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin') with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
drop policy if exists "Admin pode excluir produtos" on public.products;
create policy "Admin pode excluir produtos" on public.products for delete to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Depois de criar sua conta no site, substitua o e-mail abaixo pelo seu.
-- Execute este comando para dar permissão de administrador:
-- update auth.users
-- set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
-- where email = 'SEU_EMAIL_AQUI';
-- Saia e entre novamente no site para atualizar a sessão.
