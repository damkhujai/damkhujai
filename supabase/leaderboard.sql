-- Optional. Safe to run more than once. Supabase -> SQL Editor -> paste -> Run.
-- The leaderboard page works without this file (names fall back to the part of the email before "@").
-- Run it to let people choose a display name, and to let the admin publish the weekly hero's promo.

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (display_name is null or char_length(display_name) between 2 and 30),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "anyone reads profiles" on public.profiles;
drop policy if exists "users write own profile" on public.profiles;
drop policy if exists "users update own profile" on public.profiles;
create policy "anyone reads profiles" on public.profiles for select using (true);
create policy "users write own profile" on public.profiles for insert to authenticated with check (user_id = auth.uid());
create policy "users update own profile" on public.profiles for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Weekly hero promo shown on the leaderboard. week_start = Saturday 00:00 Bangladesh time (UTC+6) of the week it runs,
-- e.g. '2026-12-04 18:00:00+00'. Only the admin approves rows (status = 'approved').
create table if not exists public.promos (
  id uuid primary key default gen_random_uuid(),
  week_start timestamptz not null,
  user_id uuid references auth.users(id) on delete set null,
  brand text not null check (char_length(brand) between 2 and 60),
  tagline text check (tagline is null or char_length(tagline) <= 120),
  url text check (url is null or url ~ '^https?://'),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
alter table public.promos enable row level security;
drop policy if exists "anyone reads approved promos" on public.promos;
drop policy if exists "admin manages promos" on public.promos;
create policy "anyone reads approved promos" on public.promos for select using (status = 'approved');
create policy "admin manages promos" on public.promos for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select on public.profiles, public.promos to anon, authenticated;
grant insert, update on public.profiles to authenticated;
grant insert, update, delete on public.promos to authenticated;
