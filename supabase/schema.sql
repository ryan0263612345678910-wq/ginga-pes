create extension if not exists pgcrypto;

create table if not exists public.licenses (
  id uuid primary key default gen_random_uuid(),
  serial_hash text not null unique,
  device_id text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  activated_at timestamptz
);

alter table public.licenses enable row level security;

create or replace function public.activate_license(p_serial_hash text, p_device_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  current_license public.licenses%rowtype;
begin
  if length(p_serial_hash) <> 64 or length(p_device_id) < 4 or length(p_device_id) > 160 then
    return jsonb_build_object('success', false, 'message', 'Dados de ativação inválidos.');
  end if;

  select * into current_license
  from public.licenses
  where serial_hash = p_serial_hash
  for update;

  if not found or not current_license.active then
    return jsonb_build_object('success', false, 'message', 'Serial inválido ou revogado.');
  end if;

  if current_license.device_id is not null and current_license.device_id <> p_device_id then
    return jsonb_build_object('success', false, 'message', 'Este serial já está vinculado a outro dispositivo.');
  end if;

  update public.licenses
  set device_id = p_device_id, activated_at = coalesce(activated_at, now())
  where id = current_license.id;

  return jsonb_build_object('success', true, 'message', 'Ativação concluída.');
end;
$$;

revoke all on function public.activate_license(text, text) from public, anon, authenticated;
grant execute on function public.activate_license(text, text) to service_role;
