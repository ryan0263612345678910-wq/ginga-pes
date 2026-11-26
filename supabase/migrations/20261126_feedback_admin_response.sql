-- Enables the admin to answer critical customer feedback.
-- Run this migration once in the Supabase SQL Editor.
alter table public.store_feedback
  add column if not exists admin_response text not null default '';
