-- WAREROOM 3.0 — Advanced AI Features Migration 0004
-- Reuses existing profiles, garments, outfits, wear_logs, notifications tables.
-- Adds ONLY required private user-scoped tables with strict RLS policies and indexes.
-- Non-destructive: preserves all existing user records.

-- 1. PERSONAL BODY & STYLE PROFILE (optional measurements, strictly private)
create table if not exists public.body_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  unit text not null default 'cm' check (unit in ('cm', 'in')),
  height numeric(6,2) check (height is null or (height > 0 and height < 300)),
  shoulder numeric(6,2) check (shoulder is null or (shoulder > 0 and shoulder < 150)),
  chest numeric(6,2) check (chest is null or (chest > 0 and chest < 250)),
  waist numeric(6,2) check (waist is null or (waist > 0 and waist < 250)),
  hip numeric(6,2) check (hip is null or (hip > 0 and hip < 250)),
  inseam numeric(6,2) check (inseam is null or (inseam > 0 and inseam < 160)),
  preferred_size text not null default '' check (char_length(preferred_size) <= 40),
  preferred_fit text not null default 'Relaxed',
  favourite_colors text[] not null default '{}',
  preferred_cuts text[] not null default '{}',
  culture_style_notes text not null default 'Balanced' check (culture_style_notes in ('Western', 'Indian', 'Balanced', 'Fusion')),
  comfort_preferences text[] not null default '{}',
  styling_goals text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists body_profiles_updated_at on public.body_profiles;
create trigger body_profiles_updated_at before update on public.body_profiles
for each row execute function public.set_updated_at();

alter table public.body_profiles enable row level security;
drop policy if exists "body_profiles_all_own" on public.body_profiles;
create policy "body_profiles_all_own" on public.body_profiles for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 2. OUTFIT SCORES (deterministic scoring history + optional AI explanation)
create table if not exists public.outfit_scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  outfit_id uuid references public.outfits(id) on delete cascade,
  garment_ids uuid[] not null default '{}',
  occasion text not null default 'Everyday',
  overall_score integer not null check (overall_score between 0 and 100),
  tier text not null,
  breakdown jsonb not null default '{}'::jsonb,
  ai_explanation text,
  explanation_mode text not null default 'local' check (explanation_mode in ('gemini', 'openai', 'local')),
  created_at timestamptz not null default now()
);

create index if not exists idx_outfit_scores_user on public.outfit_scores(user_id, created_at desc);

alter table public.outfit_scores enable row level security;
drop policy if exists "outfit_scores_all_own" on public.outfit_scores;
create policy "outfit_scores_all_own" on public.outfit_scores for all
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and (outfit_id is null or exists (select 1 from public.outfits o where o.id = outfit_id and o.user_id = auth.uid()))
  );

-- 3. TRY-ON SESSIONS (metadata + private storage path, explicit consent record)
create table if not exists public.try_on_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  garment_ids uuid[] not null default '{}',
  mode text not null default 'local_composite' check (mode in ('local_composite', 'local_layered_2d', 'configured_api')),
  is_simulated boolean not null default true,
  consent_accepted_at timestamptz not null,
  result_path text,
  label text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_try_on_sessions_user on public.try_on_sessions(user_id, created_at desc);

alter table public.try_on_sessions enable row level security;
drop policy if exists "try_on_sessions_all_own" on public.try_on_sessions;
create policy "try_on_sessions_all_own" on public.try_on_sessions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. NOTIFICATION PREFERENCES (timezone-aware daily outfit reminders + deduplication)
create table if not exists public.notification_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  enabled boolean not null default false,
  reminder_time text not null default '08:00' check (reminder_time ~ '^\d{2}:\d{2}$'),
  timezone text not null default 'Asia/Kolkata',
  preferred_days integer[] not null default array[1,2,3,4,5] check (array_length(preferred_days, 1) is null or preferred_days <@ array[0,1,2,3,4,5,6]),
  default_occasion text not null default 'Everyday',
  use_weather boolean not null default true,
  use_calendar_events boolean not null default true,
  push_enabled boolean not null default false,
  last_sent_key text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists notification_preferences_updated_at on public.notification_preferences;
create trigger notification_preferences_updated_at before update on public.notification_preferences
for each row execute function public.set_updated_at();

alter table public.notification_preferences enable row level security;
drop policy if exists "notification_preferences_all_own" on public.notification_preferences;
create policy "notification_preferences_all_own" on public.notification_preferences for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 5. PUSH SUBSCRIPTIONS (Web Push API subscriptions scoped per user)
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth_secret text not null,
  user_agent text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, endpoint)
);

create index if not exists idx_push_subscriptions_user on public.push_subscriptions(user_id);

alter table public.push_subscriptions enable row level security;
drop policy if exists "push_subscriptions_all_own" on public.push_subscriptions;
create policy "push_subscriptions_all_own" on public.push_subscriptions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 6. SUSTAINABILITY SNAPSHOTS (real logged wardrobe metrics over time)
create table if not exists public.sustainability_snapshots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  period_type text not null check (period_type in ('week', 'month', 'year')),
  period_key text not null,
  score integer check (score is null or (score between 0 and 100)),
  utilization_pct integer not null default 0 check (utilization_pct between 0 and 100),
  avg_wear_count numeric(8,2) not null default 0,
  unused_count integer not null default 0,
  metrics jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (user_id, period_type, period_key)
);

create index if not exists idx_sustainability_snapshots_user on public.sustainability_snapshots(user_id, period_key desc);

alter table public.sustainability_snapshots enable row level security;
drop policy if exists "sustainability_snapshots_all_own" on public.sustainability_snapshots;
create policy "sustainability_snapshots_all_own" on public.sustainability_snapshots for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 7. PRIVATE TRY-ON STORAGE BUCKET (never public, owner-prefix only)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'try-on-private',
  'try-on-private',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "try_on_private_select_own" on storage.objects;
create policy "try_on_private_select_own" on storage.objects for select
  using (
    bucket_id = 'try-on-private'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "try_on_private_insert_own" on storage.objects;
create policy "try_on_private_insert_own" on storage.objects for insert
  with check (
    bucket_id = 'try-on-private'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "try_on_private_update_own" on storage.objects;
create policy "try_on_private_update_own" on storage.objects for update
  using (
    bucket_id = 'try-on-private'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'try-on-private'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "try_on_private_delete_own" on storage.objects;
create policy "try_on_private_delete_own" on storage.objects for delete
  using (
    bucket_id = 'try-on-private'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
