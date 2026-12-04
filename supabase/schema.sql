-- Run once in Supabase → SQL Editor.
create table public.admins (email text primary key);
insert into public.admins (email) values ('mail.sranik@gmail.com');

create table public.shops (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  owner_email text,
  name text not null check (char_length(name) between 2 and 100),
  category text not null check (category in ('food-court','thrifting','others')),
  lat double precision not null check (lat between 20.5 and 26.8),
  lng double precision not null check (lng between 88.0 and 92.8),
  area text, address text, description text, hours text, phone text,
  tags text[],
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  admin_note text,
  created_at timestamptz not null default now()
);

create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where lower(email) = lower(coalesce(auth.jwt() ->> 'email','')))
$$;

alter table public.admins enable row level security;
alter table public.shops enable row level security;

create policy "admin reads own row" on public.admins for select using (lower(email) = lower(coalesce(auth.jwt() ->> 'email','')));

create policy "anyone reads approved" on public.shops for select using (status = 'approved');
create policy "owner reads own" on public.shops for select using (owner_id = auth.uid());
create policy "owner submits pending" on public.shops for insert with check (owner_id = auth.uid() and status = 'pending');
create policy "owner deletes own" on public.shops for delete using (owner_id = auth.uid());
create policy "admin full access" on public.shops for all using (public.is_admin()) with check (public.is_admin());

-- Table access for the API roles (RLS above still decides which rows are visible).
grant usage on schema public to anon, authenticated;
grant select on public.shops to anon;
grant select, insert, update, delete on public.shops to authenticated;
grant select on public.admins to authenticated;
grant execute on function public.is_admin() to anon, authenticated;
-- Admin-only approve/reject that bypasses row-level-security edge cases but still checks is_admin().
create or replace function public.admin_set_shop_status(p_id uuid, p_status text, p_note text default null)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'Only an admin can change a shop status';
  end if;
  if p_status not in ('pending','approved','rejected') then
    raise exception 'Invalid status %', p_status;
  end if;
  update public.shops set status = p_status, admin_note = p_note where id = p_id;
  if not found then
    raise exception 'Shop not found';
  end if;
end $$;
revoke all on function public.admin_set_shop_status(uuid, text, text) from public, anon;
grant execute on function public.admin_set_shop_status(uuid, text, text) to authenticated;

-- ===== Reviews & ratings (same as supabase/add-reviews.sql) =====
-- Run once in Supabase -> SQL Editor (safe to run again). Adds reviews + ratings.
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  user_email text,
  rating int not null check (rating between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (shop_id, user_id)
);

-- A person can review an approved shop, but never their own.
create or replace function public.can_review(p_shop uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.shops where id = p_shop and status = 'approved' and owner_id <> auth.uid())
$$;

alter table public.reviews enable row level security;

drop policy if exists "anyone reads reviews" on public.reviews;
drop policy if exists "users add own review" on public.reviews;
drop policy if exists "users edit own review" on public.reviews;
drop policy if exists "users delete own review" on public.reviews;
drop policy if exists "admin manages reviews" on public.reviews;
create policy "anyone reads reviews" on public.reviews for select using (true);
create policy "users add own review" on public.reviews for insert to authenticated with check (user_id = auth.uid() and public.can_review(shop_id));
create policy "users edit own review" on public.reviews for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid() and public.can_review(shop_id));
create policy "users delete own review" on public.reviews for delete to authenticated using (user_id = auth.uid());
create policy "admin manages reviews" on public.reviews for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Average rating per shop, shown on the map.
create or replace view public.shop_ratings as
  select shop_id, round(avg(rating)::numeric, 1)::float8 as avg_rating, count(*)::int as review_count
  from public.reviews group by shop_id;

grant select on public.reviews to anon, authenticated;
grant insert, update, delete on public.reviews to authenticated;
grant select on public.shop_ratings to anon, authenticated;
grant execute on function public.can_review(uuid) to authenticated;

-- ===== v2 upgrade (same as supabase/v2-upgrade.sql) =====
-- Run once in Supabase -> SQL Editor AFTER supabase/add-reviews.sql (safe to run again).
-- Adds: more categories, price level, owner-vs-suggestion, review aspects, saved places, reports.

-- 1) More categories
alter table public.shops drop constraint if exists shops_category_check;
alter table public.shops add constraint shops_category_check
  check (category in ('food-court','thrifting','local-shops','accessories','local-markets','others'));

-- 2) Price level (1 = budget, 2 = moderate, 3 = premium) and owner / suggestion flag
alter table public.shops add column if not exists price_level smallint check (price_level between 1 and 3);
alter table public.shops add column if not exists is_owner boolean not null default true;

-- 3) Review aspects (overall stays in `rating`)
alter table public.reviews add column if not exists quality smallint check (quality between 1 and 5);
alter table public.reviews add column if not exists affordability smallint check (affordability between 1 and 5);
alter table public.reviews add column if not exists service smallint check (service between 1 and 5);

-- Owners cannot review their own shop (people who only suggested a shop can).
create or replace function public.can_review(p_shop uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.shops where id = p_shop and status = 'approved' and not (is_owner and owner_id = auth.uid()))
$$;

create or replace view public.shop_ratings as
  select shop_id, round(avg(rating)::numeric, 1)::float8 as avg_rating, count(*)::int as review_count,
         round(avg(affordability)::numeric, 1)::float8 as avg_affordability
  from public.reviews group by shop_id;
grant select on public.shop_ratings to anon, authenticated;

-- 4) Saved places
create table if not exists public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  shop_id uuid not null references public.shops(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, shop_id)
);
alter table public.favorites enable row level security;
drop policy if exists "own favorites" on public.favorites;
create policy "own favorites" on public.favorites for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, delete on public.favorites to authenticated;

-- 5) Reports of incorrect information
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reporter_email text,
  reason text not null check (reason in ('wrong-location','closed','wrong-info','spam','other')),
  details text check (details is null or char_length(details) <= 500),
  status text not null default 'open' check (status in ('open','resolved')),
  created_at timestamptz not null default now()
);
alter table public.reports enable row level security;
drop policy if exists "users file reports" on public.reports;
drop policy if exists "admin manages reports" on public.reports;
create policy "users file reports" on public.reports for insert to authenticated with check (reporter_id = auth.uid() and status = 'open');
create policy "admin manages reports" on public.reports for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant insert on public.reports to authenticated;
grant select, update, delete on public.reports to authenticated;
