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
