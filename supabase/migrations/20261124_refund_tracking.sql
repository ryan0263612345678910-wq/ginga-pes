-- Ginga PES: mensagem pública para acompanhamento de reembolsos.
-- Execute no Supabase SQL Editor uma única vez.
alter table public.refund_requests
  add column if not exists customer_update text;
