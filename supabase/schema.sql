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
