-- Admin dashboard step 5: settings Asili controls (docs/admin-dashboard-plan.md).
-- Same rules as the other admin actions: each function checks the caller is an admin, makes one
-- change and writes one log line. Buyer pages pick changes up within about 10 minutes.

-- Show or hide a shelf for buyers.
create or replace function public.admin_set_category_shown(p_slug text, p_shown boolean)
returns void language plpgsql security definer set search_path = public as $$
declare c categories;
begin
  perform private.require_admin();
  select * into c from categories where slug = p_slug for update;
  if c.id is null then raise exception 'Unknown shelf'; end if;
  update categories set shown = p_shown where id = c.id;
  perform private.log_admin(case when p_shown then 'show shelf' else 'hide shelf' end, null, null, c.name,
    jsonb_build_object('shown', c.shown), jsonb_build_object('shown', p_shown), null);
end $$;

-- Add a concern, or change its name, the words buyers use for it, and the "see a doctor" note.
-- Words are kept lower case, trimmed, without repeats.
create or replace function public.admin_save_concern(p_slug text, p_name text, p_words text[], p_see_doctor boolean)
returns text language plpgsql security definer set search_path = public as $$
declare c concerns; nm text := trim(coalesce(p_name, '')); words text[]; s text;
begin
  perform private.require_admin();
  if length(nm) not between 2 and 60 then raise exception 'Give the concern a name (2 to 60 letters)'; end if;
  select coalesce(array_agg(distinct w order by w), '{}') into words
    from (select lower(regexp_replace(trim(x), '\s+', ' ', 'g')) as w from unnest(coalesce(p_words, '{}')) x) t
   where w <> '';
  if array_length(words, 1) > 40 then raise exception 'Up to 40 words per concern'; end if;
  if exists (select 1 from unnest(words) w where length(w) > 40) then raise exception 'Keep each word or phrase under 40 letters'; end if;
  if exists (select 1 from concerns where lower(name) = lower(nm) and slug is distinct from nullif(trim(p_slug), '')) then
    raise exception 'A concern with that name already exists';
  end if;

  if nullif(trim(p_slug), '') is null then
    s := trim(both '-' from regexp_replace(lower(nm), '[^a-z0-9]+', '-', 'g'));
    if s = '' then raise exception 'Use letters or numbers in the name'; end if;
    if exists (select 1 from concerns where slug = s) then raise exception 'A concern with that name already exists'; end if;
    insert into concerns (slug, name, synonyms, see_doctor_note) values (s, nm, words, coalesce(p_see_doctor, false));
    perform private.log_admin('add concern', null, null, nm, null,
      jsonb_build_object('words', words, 'see_doctor', coalesce(p_see_doctor, false)), null);
    return s;
  end if;

  select * into c from concerns where slug = trim(p_slug) for update;
  if c.id is null then raise exception 'Unknown concern'; end if;
  update concerns set name = nm, synonyms = words, see_doctor_note = coalesce(p_see_doctor, c.see_doctor_note) where id = c.id;
  perform private.log_admin('edit concern', null, null, nm,
    jsonb_build_object('name', c.name, 'words', c.synonyms, 'see_doctor', c.see_doctor_note),
    jsonb_build_object('name', nm, 'words', words, 'see_doctor', coalesce(p_see_doctor, c.see_doctor_note)), null);
  return c.slug;
end $$;

-- Add an area (town or neighbourhood with its map point), or correct one.
-- Moving an area's point doesn't move makers already in it; fix those on the maker's page.
create or replace function public.admin_save_area(p_id int, p_name text, p_city text, p_lat double precision, p_lng double precision)
returns int language plpgsql security definer set search_path = public as $$
declare a areas; nm text := trim(coalesce(p_name, '')); ct text := trim(coalesce(p_city, '')); new_id int;
begin
  perform private.require_admin();
  if length(nm) not between 2 and 60 then raise exception 'Give the area a name (2 to 60 letters)'; end if;
  if length(ct) not between 2 and 60 then raise exception 'Give the town or city (2 to 60 letters)'; end if;
  if p_lat is null or p_lng is null or p_lat not between -5 and 5.5 or p_lng not between 33.5 and 42 then
    raise exception 'That point is outside Kenya';
  end if;
  if exists (select 1 from areas where lower(name) = lower(nm) and id is distinct from p_id) then
    raise exception 'An area with that name already exists';
  end if;
  if p_id is null then
    insert into areas (name, city, lat, lng) values (nm, ct, p_lat, p_lng) returning id into new_id;
    perform private.log_admin('add area', null, null, nm, null,
      jsonb_build_object('city', ct, 'lat', p_lat, 'lng', p_lng), null);
    return new_id;
  end if;
  select * into a from areas where id = p_id for update;
  if a.id is null then raise exception 'Unknown area'; end if;
  update areas set name = nm, city = ct, lat = p_lat, lng = p_lng where id = p_id;
  perform private.log_admin('edit area', null, null, nm,
    jsonb_build_object('name', a.name, 'city', a.city, 'lat', a.lat, 'lng', a.lng),
    jsonb_build_object('name', nm, 'city', ct, 'lat', p_lat, 'lng', p_lng), null);
  return p_id;
end $$;

revoke execute on function public.admin_set_category_shown(text, boolean), public.admin_save_concern(text, text, text[], boolean),
  public.admin_save_area(int, text, text, double precision, double precision) from public, anon;
grant execute on function public.admin_set_category_shown(text, boolean), public.admin_save_concern(text, text, text[], boolean),
  public.admin_save_area(int, text, text, double precision, double precision) to authenticated;
