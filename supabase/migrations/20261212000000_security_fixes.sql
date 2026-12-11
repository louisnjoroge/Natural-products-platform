-- Security fixes from the code audit (11 Dec 2026).
--
-- 1. A logged-in user could change their own profile's phone number and role (e.g. to "admin"),
--    and so take a maker's phone number before the maker signed up. Profiles are now written only
--    by the database itself (new account, confirmed phone, account deletion); users may read their own.
--    This also stops a maker deleting their own profile to get round the one-shop rule.
-- 2. A test shop moved to a new account whose phone merely matched, without the phone being
--    confirmed. It now moves only once the phone is confirmed with a code.
-- 3. Anyone logged in could create an order (even a "confirmed" one) against any maker, which
--    would block that maker's "Delete my account". Orders can't be created by users directly;
--    in-app orders will come through a checked database step when they are built.

-- 1. Profiles: read your own; no direct writes.
drop policy if exists "own profile" on profiles;
create policy "see own profile" on profiles for select using (id = auth.uid());
revoke insert, update, delete on profiles from anon, authenticated;

-- 2. Move an earlier test shop (made with the old anonymous login under this phone) to the
--    account that has now confirmed that phone.
create or replace function private.claim_test_shop(uid uuid, p text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p is null or exists (select 1 from public.makers where owner_id = uid) then return; end if;
  update public.makers set owner_id = uid
  where id = (
    select m.id from public.makers m
    join public.profiles pr on pr.id = m.owner_id
    join auth.users u on u.id = m.owner_id
    where pr.phone_unverified = p and u.is_anonymous and m.data_origin = 'test'
    order by m.created_at desc limit 1
  );
end $$;
revoke execute on function private.claim_test_shop(uuid, text) from public, anon, authenticated;

create or replace function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare p text := case when new.phone is null or new.phone = '' then null
                       when left(new.phone, 1) = '+' then new.phone else '+' || new.phone end;
begin
  insert into public.profiles (id, phone, phone_unverified, role)
  values (new.id, case when new.phone_confirmed_at is not null then p end,
          coalesce(p, left(new.raw_user_meta_data->>'phone', 20)), 'maker')
  on conflict (id) do nothing;
  if new.phone_confirmed_at is not null then
    perform private.claim_test_shop(new.id, p);
  end if;
  return new;
end $$;

create or replace function private.handle_phone_confirmed() returns trigger
language plpgsql security definer set search_path = public as $$
declare p text := case when left(new.phone, 1) = '+' then new.phone else '+' || new.phone end;
begin
  update public.profiles set phone = p
  where id = new.id and phone is distinct from p
    and not exists (select 1 from public.profiles o where o.phone = p and o.id <> new.id);
  perform private.claim_test_shop(new.id, p);
  return new;
end $$;

-- 3. Orders and their items: no direct creation by users.
drop policy if exists "buyer places order" on orders;
revoke insert, update, delete on orders, order_items from anon, authenticated;
