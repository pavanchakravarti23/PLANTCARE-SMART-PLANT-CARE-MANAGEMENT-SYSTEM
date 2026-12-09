-- PlantCare 2.0 — Supabase PostgreSQL + Realtime Schema
-- Run this script once in your Supabase SQL Editor (https://supabase.com/dashboard).

-- 1. Farmer / Citizen Pest & Field Issue Reports
create table if not exists public.community_reports (
  id text primary key,
  reporter_name text not null,
  reporter_role text not null default 'farmer',
  location_ward text not null,
  crop_or_plant text not null,
  severity text not null check (severity in ('low', 'medium', 'high')),
  symptoms jsonb not null default '[]'::jsonb,
  description text not null,
  status text not null default 'pending' check (status in ('pending', 'verified', 'resolved', 'dismissed')),
  officer_notes text,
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

-- 3. Enable Row Level Security (Community Demo Public Read / Authenticated or Anon Write)
alter table public.community_reports enable row level security;
alter table public.officer_advisories enable row level security;

drop policy if exists "Public read community_reports" on public.community_reports;
create policy "Public read community_reports"
  on public.community_reports for select using (true);

drop policy if exists "Public upsert community_reports" on public.community_reports;
create policy "Public upsert community_reports"
  on public.community_reports for all using (true) with check (true);

drop policy if exists "Public read officer_advisories" on public.officer_advisories;
create policy "Public read officer_advisories"
  on public.officer_advisories for select using (true);

drop policy if exists "Public upsert officer_advisories" on public.officer_advisories;
create policy "Public upsert officer_advisories"
  on public.officer_advisories for all using (true) with check (true);

-- 4. Enable Realtime replication for instant Citizen <-> Farmer <-> Officer sync
alter publication supabase_realtime add table public.community_reports;
alter publication supabase_realtime add table public.officer_advisories;
