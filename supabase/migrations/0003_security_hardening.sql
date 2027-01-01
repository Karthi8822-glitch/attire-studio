-- Attire Studio — Security Hardening Migration 0003
-- Fixes Supabase Security Advisor warnings:
--   1. Mutable search_path in public.set_updated_at()
--   2. Unnecessary anon execution permission on public.handle_new_user()
--   3. Unnecessary authenticated execution permission on public.handle_new_user()
-- Also tightens trigger-only function privileges while preserving signup profile creation.

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke execute on function public.set_updated_at() from public, anon, authenticated;

-- Preserve SECURITY DEFINER and locked search_path for auth.users signup trigger
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- Confirm trigger remains bound on auth.users
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Tighten ai_usage_logs & stylist_messages CHECK constraints to honestly record Gemini AI mode
alter table public.ai_usage_logs drop constraint if exists ai_usage_logs_mode_check;
alter table public.ai_usage_logs add constraint ai_usage_logs_mode_check
  check (mode in ('gemini', 'openai', 'local', 'tryon'));

alter table public.stylist_messages drop constraint if exists stylist_messages_mode_check;
alter table public.stylist_messages add constraint stylist_messages_mode_check
  check (mode in ('gemini', 'openai', 'local'));
