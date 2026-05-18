-- Trip Planner — full schema, to apply once on a fresh Supabase project.
-- All RLS policies are permissive (single-tenant deployment). Anyone with
-- the publishable key can read/write everything within this project.

create extension if not exists "pgcrypto";

-- ---------- Trip configuration (single row) ----------

create table if not exists trip_config (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  start_date date not null,
  end_date date not null,
  location text,
  home_latitude double precision,
  home_longitude double precision,
  language text default 'fr' check (language in ('fr', 'en')),
  singleton boolean default true unique
);

-- ---------- Family / group members ----------

create table if not exists family_members (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  display_color text,
  is_voter boolean default true,
  is_admin boolean default false,
  email text,
  created_at timestamptz default now()
);

-- ---------- Items (anything votable) ----------

create table if not exists items (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('activity','film','dish','game','restaurant','custom')),
  subcategory text,
  title text not null,
  description text,
  location text,
  distance_minutes integer,
  latitude double precision,
  longitude double precision,
  price text,
  duration text,
  baby_friendly text check (baby_friendly in ('yes','no','partial','unknown')),
  reservation_needed boolean default false,
  reservation_note text,
  closures text,
  external_link text,
  added_by uuid references family_members(id),
  is_seed boolean default false,
  meta jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);

create index if not exists items_category_idx on items(category);
create index if not exists items_created_at_idx on items(created_at desc);
create index if not exists items_coords_idx on items(latitude, longitude)
  where latitude is not null and longitude is not null;

-- ---------- Votes ----------

create table if not exists votes (
  id uuid primary key default gen_random_uuid(),
  member_id uuid references family_members(id) on delete cascade,
  item_id uuid references items(id) on delete cascade,
  score integer check (score between 0 and 4),
  comment text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(member_id, item_id)
);

create index if not exists votes_item_idx on votes(item_id);
create index if not exists votes_member_idx on votes(member_id);

-- ---------- Schedule slots ----------

create table if not exists schedule_slots (
  id uuid primary key default gen_random_uuid(),
  day date not null,
  slot text not null check (slot in ('matin','dejeuner','midi','apres_midi','diner','soir')),
  item_id uuid references items(id) on delete cascade,
  note text,
  is_locked boolean default false,
  created_at timestamptz default now()
);

create index if not exists schedule_slots_day_slot_idx on schedule_slots(day, slot);

-- ---------- Slot participants ----------

create table if not exists slot_participants (
  id uuid primary key default gen_random_uuid(),
  schedule_slot_id uuid references schedule_slots(id) on delete cascade,
  member_id uuid references family_members(id) on delete cascade,
  created_at timestamptz default now(),
  unique(schedule_slot_id, member_id)
);

create index if not exists slot_participants_slot_idx on slot_participants(schedule_slot_id);
create index if not exists slot_participants_member_idx on slot_participants(member_id);

-- ---------- Item discussion comments ----------

create table if not exists item_comments (
  id uuid primary key default gen_random_uuid(),
  item_id uuid references items(id) on delete cascade,
  member_id uuid references family_members(id) on delete cascade,
  body text not null check (length(body) > 0 and length(body) <= 2000),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists item_comments_item_idx on item_comments(item_id, created_at);
create index if not exists item_comments_member_idx on item_comments(member_id);

-- ---------- Aggregate view of vote stats ----------

create or replace view item_vote_stats as
select
  i.id as item_id,
  count(v.id)::int as vote_count,
  coalesce(avg(v.score), 0)::numeric(3,2) as avg_score,
  sum(case when v.score = 4 then 1 else 0 end)::int as loves,
  sum(case when v.score = 0 then 1 else 0 end)::int as nopes,
  sum(case when v.score >= 3 then 1 else 0 end)::int as positives
from items i
left join votes v on v.item_id = i.id
group by i.id;

-- ---------- RLS (permissive — single-tenant) ----------

alter table trip_config enable row level security;
alter table family_members enable row level security;
alter table items enable row level security;
alter table votes enable row level security;
alter table schedule_slots enable row level security;
alter table slot_participants enable row level security;
alter table item_comments enable row level security;

drop policy if exists "anon all" on trip_config;
drop policy if exists "anon all" on family_members;
drop policy if exists "anon all" on items;
drop policy if exists "anon all" on votes;
drop policy if exists "anon all" on schedule_slots;
drop policy if exists "anon all" on slot_participants;
drop policy if exists "anon all" on item_comments;

create policy "anon all" on trip_config for all using (true) with check (true);
create policy "anon all" on family_members for all using (true) with check (true);
create policy "anon all" on items for all using (true) with check (true);
create policy "anon all" on votes for all using (true) with check (true);
create policy "anon all" on schedule_slots for all using (true) with check (true);
create policy "anon all" on slot_participants for all using (true) with check (true);
create policy "anon all" on item_comments for all using (true) with check (true);

-- ---------- Grants ----------

grant usage on schema public to anon, authenticated, service_role;
grant all on trip_config to anon, authenticated, service_role;
grant all on family_members to anon, authenticated, service_role;
grant all on items to anon, authenticated, service_role;
grant all on votes to anon, authenticated, service_role;
grant all on schedule_slots to anon, authenticated, service_role;
grant all on slot_participants to anon, authenticated, service_role;
grant all on item_comments to anon, authenticated, service_role;
grant select on item_vote_stats to anon, authenticated, service_role;

-- ---------- Realtime ----------

alter publication supabase_realtime add table trip_config;
alter publication supabase_realtime add table votes;
alter publication supabase_realtime add table items;
alter publication supabase_realtime add table schedule_slots;
alter publication supabase_realtime add table slot_participants;
alter publication supabase_realtime add table item_comments;
