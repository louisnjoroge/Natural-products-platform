-- Photo upload from the phone (docs/photo-upload-plan.md). The upload step on Asili's server makes the
-- small and large copies and returns the large one's address; saving a product with that address
-- fills in the small copy too. Each maker may send up to 60 photos a day.

create or replace function public.products_guard() returns trigger
language plpgsql set search_path = public, extensions as $$
declare
  slug text;
  uploaded constant text := '^https://[a-z0-9]+\.public\.blob\.vercel-storage\.com/photos/up-[0-9a-f-]{36}-l\.webp$';
begin
  if current_user not in ('anon', 'authenticated') then return new; end if;
  if tg_op = 'INSERT' then
    select m.slug into slug from makers m where m.id = new.maker_id;
    new.public_id   := slug || '-' || substr(md5(random()::text || clock_timestamp()::text), 1, 6);
    new.source      := 'manual';
    new.external_id := null;
    new.concerns_by_maker := true;
    new.category_by_admin := false;
    new.admin_note := null;
    if new.hidden_reason = 'admin_hidden' then new.hidden_reason := null; end if;
    new.photo_small := null; new.photo_large := null; new.photo_of := null;
    new.photo_tries := 0; new.photo_tried_at := null;
  else
    new.public_id := old.public_id; new.source := old.source; new.external_id := old.external_id;
    new.maker_id := old.maker_id;
    new.category_by_admin := old.category_by_admin; new.admin_note := old.admin_note;
    if old.category_by_admin then new.category_id := old.category_id; end if;
    if old.hidden_reason = 'admin_hidden' then
      new.is_published := false; new.hidden_reason := 'admin_hidden';
    elsif new.hidden_reason = 'admin_hidden' then
      new.hidden_reason := old.hidden_reason;
    end if;
    new.photo_small := old.photo_small; new.photo_large := old.photo_large; new.photo_of := old.photo_of;
    new.photo_tries := old.photo_tries; new.photo_tried_at := old.photo_tried_at;
  end if;
  -- A photo the maker sent from their phone: its copies already exist (made by the upload step).
  if new.image_url ~ uploaded then
    new.photo_large := new.image_url;
    new.photo_small := regexp_replace(new.image_url, '-l\.webp$', '-s.webp');
    new.photo_of    := new.image_url;
  end if;
  if new.availability_confirmed_at > now() then new.availability_confirmed_at := now(); end if;
  return new;
end $$;

create table if not exists private.photo_uploads (
  user_id uuid not null,
  day     date not null default (now() at time zone 'Africa/Nairobi')::date,
  n       int  not null default 0,
  primary key (user_id, day)
);

-- Asked by the upload step (with the sync token) before it makes copies: only a logged-in person who
-- has a shop, and at most 60 photos a day each.
create or replace function public.photo_upload_claim(p_token text, p_user uuid)
returns boolean
language plpgsql security definer set search_path = public, extensions as $$
declare n int;
begin
  perform private.require_sync_token(p_token);
  if p_user is null or not exists (select 1 from makers where owner_id = p_user) then return false; end if;
  delete from private.photo_uploads where day < (now() at time zone 'Africa/Nairobi')::date - 7;
  insert into private.photo_uploads as u (user_id) values (p_user)
  on conflict (user_id, day) do update set n = u.n + 1
  returning u.n into n;
  -- the first insert stores 0, so n counts the photos sent before this one
  return n < 60;
end $$;
revoke execute on function public.photo_upload_claim(text, uuid) from public, authenticated;
grant execute on function public.photo_upload_claim(text, uuid) to anon;
