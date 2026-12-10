-- Real phone login (free while testing).
--  * Makers log in with their phone number and a 6-digit code (Supabase phone login).
--  * While testing, only the test numbers listed in the Supabase dashboard can log in, each with
--    a fixed code; no message is sent and nothing is paid.
--  * Codes for any other number go through the "send code" step below. For now it politely refuses
--    (Asili is in testing). Later the same step will send the code by WhatsApp, with SMS as backup.
--  * A test shop made earlier with the old on-screen code moves to the verified account with the
--    same phone number, so nothing is lost.

-- Every new account gets a profile; a verified phone is recorded, and an earlier test shop made
-- under that phone number (with the old anonymous test login) moves to this account.
create or replace function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare p text := case when new.phone is null or new.phone = '' then null
                       when left(new.phone, 1) = '+' then new.phone else '+' || new.phone end;
begin
  insert into public.profiles (id, phone, phone_unverified, role)
  values (new.id, case when new.phone_confirmed_at is not null then p end,
          coalesce(p, left(new.raw_user_meta_data->>'phone', 20)), 'maker')
  on conflict (id) do nothing;

  if p is not null and not exists (select 1 from public.makers where owner_id = new.id) then
    update public.makers set owner_id = new.id
    where id = (
      select m.id from public.makers m
      join public.profiles pr on pr.id = m.owner_id
      join auth.users u on u.id = m.owner_id
      where pr.phone_unverified = p and u.is_anonymous and m.data_origin = 'test'
      order by m.created_at desc limit 1
    );
  end if;
  return new;
end $$;

-- Once the code is confirmed, the phone counts as verified on the profile.
create or replace function private.handle_phone_confirmed() returns trigger
language plpgsql security definer set search_path = public as $$
declare p text := case when left(new.phone, 1) = '+' then new.phone else '+' || new.phone end;
begin
  update public.profiles set phone = p
  where id = new.id and phone is distinct from p
    and not exists (select 1 from public.profiles o where o.phone = p and o.id <> new.id);
  return new;
end $$;
create trigger on_auth_phone_confirmed after update of phone_confirmed_at on auth.users
  for each row when (new.phone_confirmed_at is not null and new.phone is not null and new.phone <> '')
  execute function private.handle_phone_confirmed();

-- The "send code" step (Supabase Send SMS hook). Test numbers never reach it.
create or replace function public.asili_send_code(event jsonb) returns jsonb
language plpgsql set search_path = public as $$
begin
  return jsonb_build_object('error', jsonb_build_object(
    'http_code', 403,
    'message', 'Asili is still being tested, so only invited test numbers can log in for now.'));
end $$;
grant execute on function public.asili_send_code(jsonb) to supabase_auth_admin;
revoke execute on function public.asili_send_code(jsonb) from public, anon, authenticated;
