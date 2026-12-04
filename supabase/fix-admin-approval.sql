-- Safe to run more than once. Supabase -> SQL Editor -> paste -> Run.
-- Repairs admin approval: admin row, is_admin(), policies, grants, and an admin-only function the admin page uses as a fallback.

create table if not exists public.admins (email text primary key);
insert into public.admins (email) values ('mail.sranik@gmail.com') on conflict (email) do nothing;
-- Make sure stored admin emails are lower-case.
update public.admins set email = lower(email) where email <> lower(email) and not exists (select 1 from public.admins a2 where a2.email = lower(public.admins.email));

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where lower(email) = lower(coalesce(auth.jwt() ->> 'email','')))
$$;

alter table public.admins enable row level security;
alter table public.shops enable row level security;

drop policy if exists "admin reads own row" on public.admins;
create policy "admin reads own row" on public.admins for select using (lower(email) = lower(coalesce(auth.jwt() ->> 'email','')));

drop policy if exists "admin full access" on public.shops;
create policy "admin full access" on public.shops for all to authenticated using (public.is_admin()) with check (public.is_admin());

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
