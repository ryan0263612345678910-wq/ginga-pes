-- Ginga Patch: chamados de suporte
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text not null,
  message text not null,
  admin_reply text not null default '',
  status text not null default 'pending' check (status in ('pending','resolved')),
  created_at timestamptz not null default now()
);
alter table public.support_tickets enable row level security;
grant insert on public.support_tickets to anon, authenticated;
grant select, update on public.support_tickets to authenticated;
drop policy if exists "Público pode enviar chamados" on public.support_tickets;
create policy "Público pode enviar chamados" on public.support_tickets for insert to anon, authenticated with check (
  length(trim(name)) between 1 and 100
  and length(trim(email)) between 3 and 254
  and length(trim(subject)) between 1 and 120
  and length(trim(message)) between 1 and 5000
  and admin_reply = ''
  and status = 'pending'
);
drop policy if exists "Admin pode visualizar chamados" on public.support_tickets;
create policy "Admin pode visualizar chamados" on public.support_tickets for select to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
drop policy if exists "Admin pode responder chamados" on public.support_tickets;
create policy "Admin pode responder chamados" on public.support_tickets for update to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin') with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
