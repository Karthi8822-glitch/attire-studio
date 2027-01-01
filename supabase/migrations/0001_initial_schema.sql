-- Attire Studio — Production Schema Migration 0001
-- Enables RLS on all user-owned tables and enforces strict cross-table ownership isolation.

create extension if not exists "pgcrypto";

-- Helper: auto-update updated_at
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text not null default '',
  style_archetype text not null default 'Minimal',
  culture_preference text not null default 'Balanced' check (culture_preference in ('Western', 'Indian', 'Balanced', 'Fusion')),
  city text not null default 'Coimbatore',
  country text not null default 'India',
  latitude double precision,
  longitude double precision,
  currency text not null default 'INR' check (currency in ('INR', 'USD', 'EUR', 'GBP')),
  budget_monthly numeric(12,2) not null default 5000,
  color_season text,
  body_fit_preference text not null default 'Relaxed',
  onboarding_completed boolean not null default false,
  ai_consent boolean not null default false,
  community_opt_in boolean not null default false,
  calendar_consent boolean not null default false,
  reduce_motion boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

-- Auto-create profile when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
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

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "profiles_delete_own" on public.profiles for delete using (auth.uid() = id);

-- 2. GARMENTS
create table if not exists public.garments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  category text not null check (category in ('Top', 'Bottom', 'Shoes', 'Outerwear', 'Accessory', 'Dress', 'Ethnic', 'Activewear')),
  subcategory text not null default '',
  culture text not null default 'Western' check (culture in ('Western', 'Indian', 'Fusion')),
  color text not null default 'Other',
  secondary_color text,
  pattern text not null default 'Solid',
  material text not null default 'Cotton',
  brand text not null default '',
  size text not null default '',
  seasons text[] not null default array['All'],
  occasions text[] not null default array['Everyday'],
  price numeric(12,2) not null default 0 check (price >= 0 and price <= 10000000),
  purchase_date date,
  wears integer not null default 0 check (wears >= 0),
  laundry boolean not null default false,
  favourite boolean not null default false,
  image_path text,
  bg_removed boolean not null default false,
  ai_tagged boolean not null default false,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_garments_user_id on public.garments(user_id);
create index if not exists idx_garments_user_category on public.garments(user_id, category);
create index if not exists idx_garments_user_created on public.garments(user_id, created_at desc);

drop trigger if exists garments_updated_at on public.garments;
create trigger garments_updated_at before update on public.garments
for each row execute function public.set_updated_at();

alter table public.garments enable row level security;
drop policy if exists "garments_all_own" on public.garments;
create policy "garments_all_own" on public.garments for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. OUTFITS
create table if not exists public.outfits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  occasion text not null default 'Everyday',
  season text not null default 'All',
  culture text not null default 'Balanced' check (culture in ('Western', 'Indian', 'Fusion', 'Balanced')),
  reason text not null default '',
  notes text not null default '',
  rating integer check (rating is null or (rating >= 1 and rating <= 5)),
  favourite boolean not null default false,
  source text not null default 'manual' check (source in ('manual', 'generator', 'stylist', 'studio', 'remix')),
  canvas_layout jsonb not null default '[]'::jsonb,
  is_ai_generated boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_outfits_user_id on public.outfits(user_id, created_at desc);

drop trigger if exists outfits_updated_at on public.outfits;
create trigger outfits_updated_at before update on public.outfits
for each row execute function public.set_updated_at();

alter table public.outfits enable row level security;
drop policy if exists "outfits_all_own" on public.outfits;
create policy "outfits_all_own" on public.outfits for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. OUTFIT_ITEMS (strict ownership check on both outfit and garment)
create table if not exists public.outfit_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  outfit_id uuid not null references public.outfits(id) on delete cascade,
  garment_id uuid not null references public.garments(id) on delete cascade,
  slot text not null default 'main',
  position jsonb not null default '{}'::jsonb,
  unique (outfit_id, garment_id)
);

create index if not exists idx_outfit_items_outfit on public.outfit_items(outfit_id);
create index if not exists idx_outfit_items_garment on public.outfit_items(garment_id);

alter table public.outfit_items enable row level security;
drop policy if exists "outfit_items_all_own" on public.outfit_items;
create policy "outfit_items_all_own" on public.outfit_items for all
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (select 1 from public.outfits o where o.id = outfit_id and o.user_id = auth.uid())
    and exists (select 1 from public.garments g where g.id = garment_id and g.user_id = auth.uid())
  );

-- 5. PLANNED_OUTFITS
create table if not exists public.planned_outfits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  outfit_id uuid not null references public.outfits(id) on delete cascade,
  planned_date date not null,
  time_slot text not null default 'all_day' check (time_slot in ('morning', 'afternoon', 'evening', 'all_day')),
  occasion text not null default 'Everyday',
  status text not null default 'planned' check (status in ('planned', 'worn', 'skipped')),
  weather_snapshot jsonb,
  notes text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, planned_date, time_slot)
);

create index if not exists idx_planned_outfits_user_date on public.planned_outfits(user_id, planned_date);

alter table public.planned_outfits enable row level security;
drop policy if exists "planned_outfits_all_own" on public.planned_outfits;
create policy "planned_outfits_all_own" on public.planned_outfits for all
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (select 1 from public.outfits o where o.id = outfit_id and o.user_id = auth.uid())
  );

-- 6. WEAR_LOGS
create table if not exists public.wear_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  outfit_id uuid references public.outfits(id) on delete set null,
  garment_ids uuid[] not null default '{}',
  worn_date date not null default current_date,
  occasion text not null default 'Everyday',
  rating integer check (rating is null or (rating >= 1 and rating <= 5)),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_wear_logs_user_date on public.wear_logs(user_id, worn_date desc);

alter table public.wear_logs enable row level security;
drop policy if exists "wear_logs_all_own" on public.wear_logs;
create policy "wear_logs_all_own" on public.wear_logs for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 7. STYLE_FEEDBACK
create table if not exists public.style_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  outfit_id uuid references public.outfits(id) on delete set null,
  garment_id uuid references public.garments(id) on delete set null,
  signal text not null check (signal in ('like', 'dislike', 'save', 'skip', 'remix', 'wear')),
  context jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_style_feedback_user on public.style_feedback(user_id, created_at desc);

alter table public.style_feedback enable row level security;
drop policy if exists "style_feedback_all_own" on public.style_feedback;
create policy "style_feedback_all_own" on public.style_feedback for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 8. STYLIST_MESSAGES
create table if not exists public.stylist_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id text not null default 'default',
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  mode text not null default 'local' check (mode in ('openai', 'local')),
  recommended_outfits jsonb not null default '[]'::jsonb,
  optional_purchases jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_stylist_messages_user on public.stylist_messages(user_id, created_at);

alter table public.stylist_messages enable row level security;
drop policy if exists "stylist_messages_all_own" on public.stylist_messages;
create policy "stylist_messages_all_own" on public.stylist_messages for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 9. TRIPS & PACKING_ITEMS
create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  destination text not null,
  country text not null default '',
  start_date date,
  days integer not null default 3 check (days between 1 and 60),
  occasion text not null default 'Travel',
  activities text[] not null default '{}',
  culture_preference text not null default 'Balanced',
  expected_temp numeric(5,2),
  weather_summary jsonb,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_trips_user on public.trips(user_id, created_at desc);

alter table public.trips enable row level security;
drop policy if exists "trips_all_own" on public.trips;
create policy "trips_all_own" on public.trips for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create table if not exists public.packing_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  trip_id uuid not null references public.trips(id) on delete cascade,
  garment_id uuid references public.garments(id) on delete cascade,
  custom_label text,
  day_number integer,
  packed boolean not null default false,
  quantity integer not null default 1 check (quantity between 1 and 20)
);

create index if not exists idx_packing_items_trip on public.packing_items(trip_id);

alter table public.packing_items enable row level security;
drop policy if exists "packing_items_all_own" on public.packing_items;
create policy "packing_items_all_own" on public.packing_items for all
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (select 1 from public.trips t where t.id = trip_id and t.user_id = auth.uid())
    and (garment_id is null or exists (select 1 from public.garments g where g.id = garment_id and g.user_id = auth.uid()))
  );

-- 10. WISHLIST_ITEMS
create table if not exists public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  category text not null check (category in ('Top', 'Bottom', 'Shoes', 'Outerwear', 'Accessory', 'Dress', 'Ethnic', 'Activewear')),
  culture text not null default 'Western' check (culture in ('Western', 'Indian', 'Fusion')),
  color text not null default 'Other',
  brand text not null default '',
  target_price numeric(12,2) not null default 0 check (target_price >= 0),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  source_url text not null default '',
  notes text not null default '',
  purchased boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_wishlist_user on public.wishlist_items(user_id, created_at desc);

alter table public.wishlist_items enable row level security;
drop policy if exists "wishlist_all_own" on public.wishlist_items;
create policy "wishlist_all_own" on public.wishlist_items for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 11. COLOR_ANALYSES
create table if not exists public.color_analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  undertone text not null check (undertone in ('Warm', 'Cool', 'Neutral', 'Olive')),
  contrast_level text not null check (contrast_level in ('Low', 'Medium', 'High')),
  value_depth text not null check (value_depth in ('Light', 'Medium', 'Deep')),
  season_palette text not null,
  recommended_colors text[] not null default '{}',
  avoid_colors text[] not null default '{}',
  notes text not null default '',
  created_at timestamptz not null default now()
);

alter table public.color_analyses enable row level security;
drop policy if exists "color_analyses_all_own" on public.color_analyses;
create policy "color_analyses_all_own" on public.color_analyses for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 12. COMMUNITY (Opt-in only; wardrobes stay private by default)
create table if not exists public.community_groups (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  description text not null default '',
  invite_code text not null unique default encode(gen_random_bytes(5), 'hex'),
  created_at timestamptz not null default now()
);

create table if not exists public.community_group_members (
  group_id uuid not null references public.community_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

alter table public.community_groups enable row level security;
alter table public.community_group_members enable row level security;

drop policy if exists "groups_select_member_or_owner" on public.community_groups;
create policy "groups_select_member_or_owner" on public.community_groups for select
  using (
    auth.uid() = owner_id
    or exists (select 1 from public.community_group_members m where m.group_id = id and m.user_id = auth.uid())
  );
drop policy if exists "groups_insert_own" on public.community_groups;
create policy "groups_insert_own" on public.community_groups for insert with check (auth.uid() = owner_id);
drop policy if exists "groups_delete_own" on public.community_groups;
create policy "groups_delete_own" on public.community_groups for delete using (auth.uid() = owner_id);

drop policy if exists "members_select_own_group" on public.community_group_members;
create policy "members_select_own_group" on public.community_group_members for select
  using (auth.uid() = user_id or exists (select 1 from public.community_groups g where g.id = group_id and g.owner_id = auth.uid()));
drop policy if exists "members_insert_self" on public.community_group_members;
create policy "members_insert_self" on public.community_group_members for insert with check (auth.uid() = user_id);
drop policy if exists "members_delete_self" on public.community_group_members;
create policy "members_delete_self" on public.community_group_members for delete using (auth.uid() = user_id);

create table if not exists public.shared_outfits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  author_label text not null default 'Studio Member',
  group_id uuid references public.community_groups(id) on delete cascade,
  visibility text not null default 'private_group' check (visibility in ('public_community', 'private_group')),
  title text not null check (char_length(title) between 1 and 120),
  caption text not null default '',
  occasion text not null default 'Everyday',
  culture text not null default 'Balanced',
  garment_summary jsonb not null default '[]'::jsonb,
  poll_question text,
  poll_options text[] not null default '{}',
  created_at timestamptz not null default now()
);

alter table public.shared_outfits enable row level security;
drop policy if exists "shared_outfits_select" on public.shared_outfits;
create policy "shared_outfits_select" on public.shared_outfits for select
  using (
    auth.uid() = user_id
    or visibility = 'public_community'
    or (group_id is not null and exists (select 1 from public.community_group_members m where m.group_id = shared_outfits.group_id and m.user_id = auth.uid()))
  );
drop policy if exists "shared_outfits_insert_own" on public.shared_outfits;
create policy "shared_outfits_insert_own" on public.shared_outfits for insert with check (auth.uid() = user_id);
drop policy if exists "shared_outfits_delete_own" on public.shared_outfits;
create policy "shared_outfits_delete_own" on public.shared_outfits for delete using (auth.uid() = user_id);

create table if not exists public.outfit_reactions (
  id uuid primary key default gen_random_uuid(),
  shared_outfit_id uuid not null references public.shared_outfits(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  reaction_type text not null check (reaction_type in ('like', 'vote')),
  poll_option_index integer,
  created_at timestamptz not null default now(),
  unique (shared_outfit_id, user_id, reaction_type)
);

alter table public.outfit_reactions enable row level security;
drop policy if exists "reactions_select_visible" on public.outfit_reactions;
create policy "reactions_select_visible" on public.outfit_reactions for select
  using (exists (select 1 from public.shared_outfits s where s.id = shared_outfit_id and (s.visibility = 'public_community' or s.user_id = auth.uid() or exists (select 1 from public.community_group_members m where m.group_id = s.group_id and m.user_id = auth.uid()))));
drop policy if exists "reactions_write_own" on public.outfit_reactions;
create policy "reactions_write_own" on public.outfit_reactions for insert with check (auth.uid() = user_id);
drop policy if exists "reactions_delete_own" on public.outfit_reactions;
create policy "reactions_delete_own" on public.outfit_reactions for delete using (auth.uid() = user_id);

create table if not exists public.outfit_comments (
  id uuid primary key default gen_random_uuid(),
  shared_outfit_id uuid not null references public.shared_outfits(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  author_label text not null default 'Member',
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);

alter table public.outfit_comments enable row level security;
drop policy if exists "comments_select_visible" on public.outfit_comments;
create policy "comments_select_visible" on public.outfit_comments for select
  using (exists (select 1 from public.shared_outfits s where s.id = shared_outfit_id and (s.visibility = 'public_community' or s.user_id = auth.uid() or exists (select 1 from public.community_group_members m where m.group_id = s.group_id and m.user_id = auth.uid()))));
drop policy if exists "comments_insert_own" on public.outfit_comments;
create policy "comments_insert_own" on public.outfit_comments for insert with check (auth.uid() = user_id);
drop policy if exists "comments_delete_own" on public.outfit_comments;
create policy "comments_delete_own" on public.outfit_comments for delete using (auth.uid() = user_id);

create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  shared_outfit_id uuid not null references public.shared_outfits(id) on delete cascade,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (char_length(reason) between 3 and 300),
  status text not null default 'open' check (status in ('open', 'reviewed', 'dismissed')),
  created_at timestamptz not null default now()
);

alter table public.content_reports enable row level security;
drop policy if exists "reports_insert_own" on public.content_reports;
create policy "reports_insert_own" on public.content_reports for insert with check (auth.uid() = reporter_id);
drop policy if exists "reports_select_own" on public.content_reports;
create policy "reports_select_own" on public.content_reports for select using (auth.uid() = reporter_id);

-- 13. NOTIFICATIONS
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null default 'studio' check (category in ('studio', 'laundry', 'weather', 'travel', 'community', 'system')),
  title text not null,
  body text not null,
  href text not null default '/dashboard',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user on public.notifications(user_id, created_at desc);

alter table public.notifications enable row level security;
drop policy if exists "notifications_all_own" on public.notifications;
create policy "notifications_all_own" on public.notifications for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 14. AI USAGE LOGS (Rate limiting & daily budget auditing)
create table if not exists public.ai_usage_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null,
  mode text not null check (mode in ('openai', 'local', 'tryon')),
  model text,
  estimated_tokens integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_ai_usage_user_day on public.ai_usage_logs(user_id, created_at desc);

alter table public.ai_usage_logs enable row level security;
drop policy if exists "ai_usage_select_own" on public.ai_usage_logs;
create policy "ai_usage_select_own" on public.ai_usage_logs for select using (auth.uid() = user_id);
drop policy if exists "ai_usage_insert_own" on public.ai_usage_logs;
create policy "ai_usage_insert_own" on public.ai_usage_logs for insert with check (auth.uid() = user_id);
