-- Maker accounts and test labels.
--  * Every maker is labelled sample (made-up demo), test (real business testing with us) or live.
--    At launch the live database starts clean; nothing labelled sample or test moves across
--    without the maker's written agreement.
--  * Makers sign in (anonymous session while testing; verified phone login once SMS is set up),
--    create ONE shop, and manage only their own shop, products and pickup points.
--  * Fields that only Asili may set (status, verified, plan, label, sync, owner) are protected.

create type data_origin as enum ('sample', 'test', 'live');

alter table makers
  add column data_origin data_origin not null default 'test',
  add column makes       text[] not null default '{}';
update makers set data_origin = 'sample' where synced_from is null and owner_id is null;
create unique index makers_one_shop_per_owner on makers (owner_id) where owner_id is not null;

-- The phone number a tester typed (not yet verified by SMS while testing).
alter table profiles add column phone_unverified text;

-- A profile for every new account.
create or replace function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, phone_unverified, role)
  values (new.id, left(new.raw_user_meta_data->>'phone', 20), 'maker')
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- Makers created or edited from the app: protected fields are set by the database, not the phone.
create or replace function public.makers_guard() returns trigger
language plpgsql set search_path = public, extensions as $$
declare a areas; colors text[] := array['#5B2654','#1E5B3F','#7A4E2D','#A4652A','#4F4A1E','#8A5A2B','#6B2E63','#C9772B'];
begin
  if current_user not in ('anon', 'authenticated') then return new; end if;  -- Asili's own tools
  if tg_op = 'INSERT' then
    new.owner_id    := auth.uid();
    new.status      := 'active';
    new.plan        := 'listing';
    new.verified_at := null;
    new.data_origin := 'test';
    new.test_listing := true;
    new.synced_from := null;
    new.last_synced_at := null;
    new.slug        := make_maker_slug(new.business_name);
    new.brand_color := colors[1 + (abs(hashtext(new.slug)) % array_length(colors, 1))];
  else
    new.owner_id := old.owner_id; new.status := old.status; new.plan := old.plan;
    new.verified_at := old.verified_at; new.data_origin := old.data_origin; new.test_listing := old.test_listing;
    new.synced_from := old.synced_from; new.last_synced_at := old.last_synced_at; new.slug := old.slug;
  end if;
  -- Buyers only ever see an approximate point near the area centre, never the maker's address.
  select * into a from areas where id = new.area_id;
  if a.id is null then raise exception 'Choose an area from the list'; end if;
  if tg_op = 'INSERT' or new.area_id is distinct from old.area_id then
    new.approx_lat := a.lat + (random() - 0.5) * 0.004;
    new.approx_lng := a.lng + (random() - 0.5) * 0.004;
  else
    new.approx_lat := old.approx_lat; new.approx_lng := old.approx_lng;
  end if;
  return new;
end $$;
create trigger makers_guard before insert or update on makers
  for each row execute function public.makers_guard();

-- A tester can delete their own TEST shop ("Start over"); products and pickup points go with it.
create policy "owner deletes test shop" on makers for delete
  using (owner_id = auth.uid() and data_origin = 'test');

-- Products added in the app get a stable link id; source and sync fields stay Asili's.
create or replace function public.products_guard() returns trigger
language plpgsql set search_path = public, extensions as $$
declare slug text;
begin
  if current_user not in ('anon', 'authenticated') then return new; end if;
  if tg_op = 'INSERT' then
    select m.slug into slug from makers m where m.id = new.maker_id;
    new.public_id   := slug || '-' || substr(md5(random()::text || clock_timestamp()::text), 1, 6);
    new.source      := 'manual';
    new.external_id := null;
  else
    new.public_id := old.public_id; new.source := old.source; new.external_id := old.external_id;
    new.maker_id := old.maker_id;
  end if;
  return new;
end $$;
create trigger products_guard before insert or update on products
  for each row execute function public.products_guard();

-- What buyer pages read about makers (active only), with their pickup points and shops.
create view catalog_makers with (security_invoker = true) as
select
  m.slug, m.business_name, coalesce(m.tagline, '') as tagline, a.name as area,
  m.approx_lat as lat, m.approx_lng as lng, m.whatsapp, m.instagram, m.website_url,
  coalesce(m.brand_color, '#1E5B3F') as brand_color, m.till_number, (m.verified_at is not null) as verified,
  m.plan, m.delivers_countrywide, m.synced_from, m.test_listing, m.data_origin,
  coalesce((select json_agg(json_build_object('kind', l.kind, 'name', l.name, 'address', coalesce(l.address, ''),
                                              'area', coalesce(la.name, a.name), 'lat', l.lat, 'lng', l.lng, 'hours', l.hours)
                            order by l.created_at)
              from maker_locations l left join areas la on la.id = l.area_id
             where l.maker_id = m.id), '[]'::json) as locations
from makers m
join areas a on a.id = m.area_id
where m.status = 'active';
