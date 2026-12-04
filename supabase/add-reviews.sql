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
