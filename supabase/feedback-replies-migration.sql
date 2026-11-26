-- Execute once in Supabase SQL Editor to enable public admin replies.
-- Safe to run more than once.
alter table public.store_feedback
  add column if not exists admin_response text not null default '';

