-- "Delete my account and data" (Kenya Data Protection Act: right to deletion).
-- A maker deletes their own account: their shop, products, pickup points and login all go.
-- Tax invoices and orders must be kept by law, so a shop that has them is closed by Asili instead.

create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Please log in first.' using errcode = '42501';
  end if;
  if exists (select 1 from invoices i join makers m on m.id = i.maker_id where m.owner_id = uid)
     or exists (select 1 from orders o join makers m on m.id = o.maker_id where m.owner_id = uid) then
    raise exception 'Your shop has orders or tax invoices that must be kept by law. Please contact Asili to close your account.'
      using errcode = 'P0001';
  end if;
  delete from makers where owner_id = uid;   -- products, pickup points, circles etc. go with it
  delete from auth.users where id = uid;     -- profile and every way of logging in go with it
end $$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
