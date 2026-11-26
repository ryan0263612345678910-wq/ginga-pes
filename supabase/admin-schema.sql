-- Execute this file in the Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.store_products (
  id text primary key,
  name text not null,
  description text not null default '',
  price_cents integer not null default 0 check (price_cents >= 0),
  image_url text not null default '',
  platform text not null default 'PC',
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.store_orders (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null default '',
  customer_email text not null default '',
  product_name text not null,
  amount_cents integer not null default 0 check (amount_cents >= 0),
  payment_method text not null default 'PIX',
  payment_status text not null default 'pending' check (payment_status in ('pending','confirmed','refunded','cancelled')),
  payment_reference text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null default '',
  customer_email text not null default '',
  subject text not null,
  message text not null,
  status text not null default 'open' check (status in ('open','in_progress','resolved')),
  admin_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.store_feedback (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null default 'Cliente',
  rating integer not null check (rating between 1 and 5),
  message text not null,
  status text not null default 'new' check (status in ('new','reviewed','published','hidden')),
  created_at timestamptz not null default now()
);

alter table public.store_products enable row level security;
alter table public.store_orders enable row level security;
alter table public.support_tickets enable row level security;
alter table public.store_feedback enable row level security;
-- No anon/authenticated policies are created. All admin access is server-side via service role.

insert into public.store_products (id,name,description,price_cents,image_url,platform,active)
values
 ('bundle','Ginga PES Patch para PES 2021 (PC)','Patch independente para PES 2021 no PC. Não inclui cópia do jogo base; utilize uma cópia legítima. Venda e entrega dependem da confirmação de disponibilidade e dos direitos necessários.',5000,'','PC',true),
 ('remote','Instalação remota','Serviço ainda indisponível para contratação. Escopo, agenda e preço serão publicados somente quando confirmados.',0,'','PC',false),
 ('option-file','Option File','Produto planejado para PC, PS4 e PS5. Ainda indisponível.',3000,'','PC · PS4 · PS5',false)
on conflict (id) do nothing;


-- Private evidence storage and refund-request workflow.
create table if not exists public.refund_requests (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  customer_email text not null,
  order_reference text not null,
  product_name text not null,
  reason text not null,
  description text not null,
  payment_proof_path text not null default '',
  issue_proof_path text not null default '',
  status text not null default 'received' check (status in ('received','under_review','need_more_info','approved','denied','closed')),
  admin_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.refund_requests enable row level security;
-- Evidence is private: only the server-side service role can read/write it.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('refund-evidence','refund-evidence',false,8388608,array['application/pdf','image/jpeg','image/png','video/mp4','video/webm'])
on conflict (id) do update set public=false,file_size_limit=8388608,allowed_mime_types=excluded.allowed_mime_types;


-- Customer feedback is accepted only against a confirmed purchase.
alter table public.store_feedback add column if not exists customer_email text not null default '';
alter table public.store_feedback add column if not exists order_id uuid references public.store_orders(id) on delete set null;
alter table public.store_feedback add column if not exists product_name text not null default '';
alter table public.store_feedback add column if not exists admin_response text not null default '';
create unique index if not exists store_feedback_order_id_unique on public.store_feedback(order_id) where order_id is not null;

-- Publicly readable image objects; writes are performed only by the authenticated server API.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('site-images','site-images',true,8388608,array['image/png','image/jpeg','image/webp','image/svg+xml'])
on conflict (id) do update set public=true,file_size_limit=8388608,allowed_mime_types=excluded.allowed_mime_types;

create table if not exists public.site_images (
 slot text primary key check (slot in ('logo','home_hero','product_bundle','product_remote','product_option_file')),
 url text not null,
 storage_path text not null,
 updated_at timestamptz not null default now()
);
alter table public.site_images enable row level security;
