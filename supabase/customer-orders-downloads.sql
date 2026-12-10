alter table public.store_orders add column if not exists download_url text not null default '';
alter table public.store_orders add column if not exists download_released_at timestamptz;
