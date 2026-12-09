-- PlantCare Online — Supabase PostgreSQL, Realtime & Storage Schema
-- Run this script once in your Supabase SQL Editor (https://supabase.com/dashboard).

-- 1. Farmer / Citizen Geo-Tagged Pest & Field Issue Reports
create table if not exists public.community_reports (
  id text primary key,
  reporter_name text not null,
  reporter_role text not null default 'farmer',
  location_ward text not null,
  latitude double precision,
  longitude double precision,
  crop_or_plant text not null,
  severity text not null check (severity in ('low', 'medium', 'high')),
  symptoms jsonb not null default '[]'::jsonb,
  description text not null,
  photo_url text,
  status text not null default 'pending' check (status in ('pending', 'verified', 'resolved', 'dismissed')),
  officer_notes text,
  bio_control_advice text,
  created_at timestamptz not null default now()
);

-- 2. Agricultural Officer Official Advisories
create table if not exists public.officer_advisories (
  id text primary key,
  officer_name text not null,
  title text not null,
  target_zone text not null,
  target_crop text not null,
  severity text not null check (severity in ('info', 'watch', 'alert')),
  recommended_action text not null,
  created_at timestamptz not null default now()
);

-- 3. Citizen Adopted Community Trees (Geo-Tagged)
create table if not exists public.adopted_trees (
  id text primary key,
  species text not null,
  nickname text not null,
  ward_location text not null,
  latitude double precision,
  longitude double precision,
  planted_date text not null,
  last_watered_date text not null,
  health_status text not null default 'Thriving',
  survival_stage text not null default 'Planted (Day 1)',
  check_ins jsonb not null default '[]'::jsonb,
  caregiver_name text not null,
  notes text,
  photo_url text,
  created_at timestamptz not null default now()
);

-- 4. Verified Local Mandi / Market Prices
create table if not exists public.mandi_prices (
  id text primary key,
  mandi_name text not null,
  crop text not null,
  min_price numeric not null default 0,
  modal_price numeric not null default 0,
  max_price numeric not null default 0,
  price_date text not null,
  verified_by text not null,
  created_at timestamptz not null default now()
);

-- 5. Enable Row Level Security
alter table public.community_reports enable row level security;
alter table public.officer_advisories enable row level security;
alter table public.adopted_trees enable row level security;
alter table public.mandi_prices enable row level security;

drop policy if exists "Public read community_reports" on public.community_reports;
create policy "Public read community_reports" on public.community_reports for select using (true);
drop policy if exists "Public upsert community_reports" on public.community_reports;
create policy "Public upsert community_reports" on public.community_reports for all using (true) with check (true);

drop policy if exists "Public read officer_advisories" on public.officer_advisories;
create policy "Public read officer_advisories" on public.officer_advisories for select using (true);
drop policy if exists "Public upsert officer_advisories" on public.officer_advisories;
create policy "Public upsert officer_advisories" on public.officer_advisories for all using (true) with check (true);

drop policy if exists "Public read adopted_trees" on public.adopted_trees;
create policy "Public read adopted_trees" on public.adopted_trees for select using (true);
drop policy if exists "Public upsert adopted_trees" on public.adopted_trees;
create policy "Public upsert adopted_trees" on public.adopted_trees for all using (true) with check (true);

drop policy if exists "Public read mandi_prices" on public.mandi_prices;
create policy "Public read mandi_prices" on public.mandi_prices for select using (true);
drop policy if exists "Public upsert mandi_prices" on public.mandi_prices;
create policy "Public upsert mandi_prices" on public.mandi_prices for all using (true) with check (true);

-- 6. Enable Realtime Replication
alter publication supabase_realtime add table public.community_reports;
alter publication supabase_realtime add table public.officer_advisories;
alter publication supabase_realtime add table public.adopted_trees;
alter publication supabase_realtime add table public.mandi_prices;

-- 7. Optional Storage Bucket for Real Field & Sapling Photographs
insert into storage.buckets (id, name, public)
values ('plantcare-media', 'plantcare-media', true)
on conflict (id) do nothing;

drop policy if exists "Public read plantcare-media" on storage.objects;
create policy "Public read plantcare-media"
  on storage.objects for select using (bucket_id = 'plantcare-media');

drop policy if exists "Public upload plantcare-media" on storage.objects;
create policy "Public upload plantcare-media"
  on storage.objects for insert with check (bucket_id = 'plantcare-media');
