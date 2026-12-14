-- Admin dashboard, part 2 (docs/admin-dashboard-plan.md).
--
-- The power lives here, not in the page: every admin action is one function below that checks the
-- caller is an admin, makes the change and writes one line in admin_log, all in one step. The app
-- uses only the public key plus the admin's own login; there is no master key anywhere.
-- The first admin is set by hand in the database. Nothing in the app can make someone an admin
-- (profiles_guard, audit fix 1, keeps the role out of reach).
-- Beta decision (owner, 14 Dec): no second login step yet; it is switched on before launch
-- (go-live checklist) and is_admin() will then also require it.

-- Who is asking ------------------------------------------------------------------------------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'admin' from profiles where id = auth.uid()), false)
$$;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

create or replace function private.require_admin() returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
end $$;
revoke execute on function private.require_admin() from public, anon, authenticated;

-- The log: append-only, nobody edits or deletes a line ------------------------------------------
create table admin_log (
  id         bigserial primary key,
  at         timestamptz not null default now(),
  admin_id   uuid default auth.uid(),
  action     text not null,
  maker_id   uuid references makers (id) on delete set null,
  product_id uuid references products (id) on delete set null,
  target     text,             -- what it was about, readable even if the row is gone later
  before     jsonb,
  after      jsonb,
  reason     text
);
create index admin_log_at on admin_log (at desc);
create index admin_log_maker on admin_log (maker_id);
alter table admin_log enable row level security;
create policy "admins read the log" on admin_log for select to authenticated using (public.is_admin());
revoke insert, update, delete, truncate on admin_log from public, anon, authenticated;

create or replace function private.admin_log_is_append_only() returns trigger
language plpgsql as $$
begin
  if tg_op = 'UPDATE' and old.maker_id is not null and new.maker_id is null
     and (to_jsonb(new) - 'maker_id') = (to_jsonb(old) - 'maker_id') then
    return new;                                      -- a deleted maker: keep the line, drop the link
  end if;
  if tg_op = 'UPDATE' and old.product_id is not null and new.product_id is null
     and (to_jsonb(new) - 'product_id') = (to_jsonb(old) - 'product_id') then
    return new;
  end if;
  raise exception 'The admin log can''t be changed or deleted';
end $$;
create trigger admin_log_append_only before update or delete on admin_log
  for each row execute function private.admin_log_is_append_only();

create or replace function private.log_admin(p_action text, p_maker uuid, p_product uuid, p_target text,
                                             p_before jsonb, p_after jsonb, p_reason text) returns void
language sql security definer set search_path = public as $$
  insert into admin_log (action, maker_id, product_id, target, before, after, reason)
  values (p_action, p_maker, p_product, p_target, p_before, p_after, nullif(trim(p_reason), ''))
$$;
revoke execute on function private.log_admin(text, uuid, uuid, text, jsonb, jsonb, text) from public, anon, authenticated;

-- Admins can read everything they act on ------------------------------------------------------
create policy "admins read makers"          on makers          for select to authenticated using (public.is_admin());
create policy "admins read products"        on products        for select to authenticated using (public.is_admin());
create policy "admins read locations"       on maker_locations for select to authenticated using (public.is_admin());
create policy "admins read recommendations" on recommendations for select to authenticated using (public.is_admin());
create policy "admins read reports"         on reports         for select to authenticated using (public.is_admin());

-- New shops wait for an admin (owner decision, 14 Dec) -------------------------------------------
create or replace function public.makers_guard() returns trigger
language plpgsql set search_path = public, extensions as $$
declare a areas; colors text[] := array['#5B2654','#1E5B3F','#7A4E2D','#A4652A','#4F4A1E','#8A5A2B','#6B2E63','#C9772B'];
begin
  if current_user not in ('anon', 'authenticated') then return new; end if;  -- Asili's own tools
  if tg_op = 'INSERT' then
    new.owner_id    := auth.uid();
    new.status      := 'pending';
    new.status_note := null;
    new.plan        := 'listing';
    new.verified_at := null;
    new.data_origin := 'test';
    new.test_listing := true;
    new.synced_from := null;
    new.last_synced_at := null;
    new.slug        := make_maker_slug(new.business_name);
    new.brand_color := colors[1 + (abs(hashtext(new.slug)) % array_length(colors, 1))];
  else
    new.owner_id := old.owner_id; new.status := old.status; new.status_note := old.status_note; new.plan := old.plan;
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

-- A product Asili hid or moved stays that way, whatever the maker's page or website does --------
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
    new.concerns_by_maker := true;
    new.category_by_admin := false;
    new.admin_note := null;
    if new.hidden_reason = 'admin_hidden' then new.hidden_reason := null; end if;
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
  end if;
  if new.availability_confirmed_at > now() then new.availability_confirmed_at := now(); end if;
  return new;
end $$;

-- Website sync: same as before, except a category Asili set stays ------------------------------
create or replace function public.sync_maker_products(p_token text, p_maker text, p_products jsonb)
returns int
language plpgsql security definer set search_path = public, extensions as $$
declare
  m        makers;
  item     jsonb;
  pid      uuid;
  ext      text;
  price    numeric;
  pmax     numeric;
  by_maker boolean;
  seen     text[] := '{}';
  n        int := 0;
begin
  if p_token is null or not exists (
    select 1 from private.sync_secrets
     where name = 'website_sync' and token_sha256 = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
  ) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  select * into m from makers where slug = p_maker and synced_from is not null;
  if m.id is null then raise exception 'unknown synced maker %', p_maker; end if;
  if jsonb_typeof(p_products) <> 'array' or jsonb_array_length(p_products) > 2000 then
    raise exception 'products must be a list of at most 2000 items';
  end if;

  for item in select value from jsonb_array_elements(p_products) loop
    ext := nullif(trim(item->>'externalId'), '');
    continue when ext is null or ext !~ '^[A-Za-z0-9_-]{1,64}$';
    price := greatest(0, coalesce((item->>'priceKes')::numeric, 0));
    pmax  := (item->>'priceMaxKes')::numeric;
    if pmax is not null and pmax <= price then pmax := null; end if;

    insert into products (maker_id, category_id, name, description, ingredients, price_kes, price_max_kes,
                          sizes, size_prices, image_url, availability, availability_confirmed_at, is_published,
                          hidden_reason, source, source_url, external_id, public_id)
    values (m.id,
            (select id from categories where slug = item->>'category'),
            left(coalesce(item->>'name', 'Product'), 200),
            left(item->>'description', 2000),
            left(item->>'ingredients', 600),
            price, pmax,
            coalesce(array(select jsonb_array_elements_text(coalesce(item->'sizes', '[]'::jsonb))), '{}'),
            private.clean_size_prices(item->'sizePrices'),
            item->>'imageUrl',
            (case when coalesce((item->>'inStock')::boolean, true) then 'available' else 'out' end)::availability,
            now(),
            m.auto_publish_website,
            case when m.auto_publish_website then null else 'awaiting_approval' end,
            'website', item->>'url', ext, m.slug || '-' || ext)
    on conflict (maker_id, external_id) do update set
      category_id = case when products.category_by_admin then products.category_id else excluded.category_id end,
      name = excluded.name, description = excluded.description,
      ingredients = excluded.ingredients, price_kes = excluded.price_kes, price_max_kes = excluded.price_max_kes,
      sizes = excluded.sizes, size_prices = excluded.size_prices, image_url = excluded.image_url, availability = excluded.availability,
      availability_confirmed_at = now(), source_url = excluded.source_url,
      -- back on the website: shown again only if it was hidden for being missing
      is_published  = case when products.hidden_reason = 'not_on_site' then true else products.is_published end,
      hidden_reason = case when products.hidden_reason = 'not_on_site' then null else products.hidden_reason end
    returning id, concerns_by_maker into pid, by_maker;

    if not by_maker then
      delete from product_concerns where product_id = pid;
      insert into product_concerns (product_id, concern_id)
        select pid, c.id from concerns c
         where c.slug in (select jsonb_array_elements_text(coalesce(item->'concerns', '[]'::jsonb)));
    end if;

    seen := seen || ext;
    n := n + 1;
  end loop;

  if n > 0 then
    update products set is_published = false, hidden_reason = 'not_on_site'
     where maker_id = m.id and source = 'website' and external_id is not null and not (external_id = any(seen))
       and is_published;
  end if;

  update makers set last_synced_at = now() where id = m.id;
  return n;
end $$;
revoke execute on function public.sync_maker_products(text, text, jsonb) from public, authenticated;
grant execute on function public.sync_maker_products(text, text, jsonb) to anon;

-- Makers ----------------------------------------------------------------------------------------
-- Approve a waiting shop, lock a shop (reason required) or unlock it.
create or replace function public.admin_set_maker_status(p_maker uuid, p_status text, p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
declare m makers; act text;
begin
  perform private.require_admin();
  select * into m from makers where id = p_maker for update;
  if m.id is null then raise exception 'Maker not found'; end if;
  if p_status = 'suspended' then
    if length(trim(coalesce(p_reason, ''))) < 3 then raise exception 'Say why the shop is locked'; end if;
    act := 'lock';
  elsif p_status = 'active' then
    act := case m.status when 'pending' then 'approve' else 'unlock' end;
  else
    raise exception 'Status must be active or suspended';
  end if;
  update makers set status = p_status::maker_status,
                    status_note = case when p_status = 'suspended' then left(trim(p_reason), 300) end
   where id = p_maker;
  perform private.log_admin(act, m.id, null, m.business_name,
    jsonb_build_object('status', m.status, 'status_note', m.status_note),
    jsonb_build_object('status', p_status), p_reason);
end $$;

-- Details Asili is responsible for: label, area and map point, countrywide, automatic publishing.
create or replace function public.admin_update_maker(p_maker uuid, p_changes jsonb, p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
declare m makers; n makers; a areas; k text;
begin
  perform private.require_admin();
  select * into m from makers where id = p_maker for update;
  if m.id is null then raise exception 'Maker not found'; end if;
  for k in select jsonb_object_keys(p_changes) loop
    if k not in ('data_origin', 'area_id', 'approx_lat', 'approx_lng', 'delivers_countrywide', 'auto_publish_website') then
      raise exception 'Can''t change %', k;
    end if;
  end loop;
  n := m;
  if p_changes ? 'data_origin' then
    n.data_origin := (p_changes->>'data_origin')::data_origin;
    n.test_listing := n.data_origin = 'test';
    if n.data_origin = 'sample' then n.verified_at := null; end if;
  end if;
  if p_changes ? 'area_id' then
    select * into a from areas where id = (p_changes->>'area_id')::int;
    if a.id is null then raise exception 'Unknown area'; end if;
    n.area_id := a.id; n.approx_lat := a.lat; n.approx_lng := a.lng;
  end if;
  if p_changes ? 'approx_lat' or p_changes ? 'approx_lng' then
    n.approx_lat := coalesce((p_changes->>'approx_lat')::double precision, n.approx_lat);
    n.approx_lng := coalesce((p_changes->>'approx_lng')::double precision, n.approx_lng);
    if n.approx_lat not between -5 and 5.5 or n.approx_lng not between 33.5 and 42 then
      raise exception 'That point is outside Kenya';
    end if;
  end if;
  if p_changes ? 'delivers_countrywide' then n.delivers_countrywide := (p_changes->>'delivers_countrywide')::boolean; end if;
  if p_changes ? 'auto_publish_website' then n.auto_publish_website := (p_changes->>'auto_publish_website')::boolean; end if;
  update makers set data_origin = n.data_origin, test_listing = n.test_listing, verified_at = n.verified_at,
                    area_id = n.area_id, approx_lat = n.approx_lat, approx_lng = n.approx_lng,
                    delivers_countrywide = n.delivers_countrywide, auto_publish_website = n.auto_publish_website
   where id = p_maker;
  perform private.log_admin('edit maker', m.id, null, m.business_name,
    (select jsonb_object_agg(key, to_jsonb(m) -> key) from jsonb_object_keys(p_changes) key),
    p_changes, p_reason);
end $$;

-- "Verified maker" only after the checks /terms#verified promises; never for made-up makers.
create or replace function public.admin_verify_maker(p_maker uuid, p_verified boolean, p_checklist jsonb default '{}')
returns void language plpgsql security definer set search_path = public as $$
declare m makers;
begin
  perform private.require_admin();
  select * into m from makers where id = p_maker for update;
  if m.id is null then raise exception 'Maker not found'; end if;
  if p_verified then
    if m.data_origin = 'sample' then raise exception 'Made-up sample makers are never verified'; end if;
    if not coalesce((p_checklist->>'phone_confirmed')::boolean, false)
       or not coalesce((p_checklist->>'business_seen')::boolean, false) then
      raise exception 'Tick both checks first';
    end if;
  end if;
  update makers set verified_at = case when p_verified then now() end where id = p_maker;
  perform private.log_admin(case when p_verified then 'verify' else 'remove verification' end, m.id, null, m.business_name,
    jsonb_build_object('verified', m.verified_at is not null), jsonb_build_object('verified', p_verified, 'checks', p_checklist), null);
end $$;

-- Refresh from the maker's website at the next visit to their page.
create or replace function public.admin_resync_maker(p_maker uuid)
returns void language plpgsql security definer set search_path = public as $$
declare m makers;
begin
  perform private.require_admin();
  select * into m from makers where id = p_maker;
  if m.id is null or m.synced_from is null then raise exception 'This maker isn''t read from a website'; end if;
  update makers set last_synced_at = null where id = p_maker;
  perform private.log_admin('refresh from website', m.id, null, m.business_name, null, null, null);
end $$;

-- Products --------------------------------------------------------------------------------------
create or replace function public.admin_set_product_hidden(p_product uuid, p_hidden boolean, p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
declare p products;
begin
  perform private.require_admin();
  select * into p from products where id = p_product for update;
  if p.id is null then raise exception 'Product not found'; end if;
  if p_hidden then
    if length(trim(coalesce(p_reason, ''))) < 3 then raise exception 'Say why the product is hidden'; end if;
    update products set is_published = false, hidden_reason = 'admin_hidden', admin_note = left(trim(p_reason), 300)
     where id = p_product;
  else
    if p.hidden_reason is distinct from 'admin_hidden' then raise exception 'Only products Asili hid can be shown again here'; end if;
    update products set is_published = true, hidden_reason = null, admin_note = null where id = p_product;
  end if;
  perform private.log_admin(case when p_hidden then 'hide product' else 'show product' end, p.maker_id, p.id, p.name,
    jsonb_build_object('is_published', p.is_published, 'hidden_reason', p.hidden_reason),
    jsonb_build_object('is_published', not p_hidden), p_reason);
end $$;

create or replace function public.admin_set_product_category(p_product uuid, p_category text, p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
declare p products; c categories; old_slug text;
begin
  perform private.require_admin();
  select * into p from products where id = p_product for update;
  if p.id is null then raise exception 'Product not found'; end if;
  select * into c from categories where slug = p_category;
  if c.id is null then raise exception 'Unknown category'; end if;
  select slug into old_slug from categories where id = p.category_id;
  update products set category_id = c.id, category_by_admin = true where id = p_product;
  perform private.log_admin('move product', p.maker_id, p.id, p.name,
    jsonb_build_object('category', old_slug), jsonb_build_object('category', c.slug), p_reason);
end $$;

-- Queues ----------------------------------------------------------------------------------------
create or replace function public.admin_set_recommendation(p_id uuid, p_status text, p_maker_slug text default null)
returns void language plpgsql security definer set search_path = public as $$
declare r recommendations; mk uuid;
begin
  perform private.require_admin();
  select * into r from recommendations where id = p_id for update;
  if r.id is null then raise exception 'Recommendation not found'; end if;
  if nullif(trim(p_maker_slug), '') is not null then
    select id into mk from makers where slug = trim(p_maker_slug);
    if mk is null then raise exception 'No maker with that link name'; end if;
  end if;
  update recommendations set status = p_status::recommendation_status, joined_maker_id = coalesce(mk, joined_maker_id)
   where id = p_id;
  perform private.log_admin('recommendation', mk, null, r.maker_name,
    jsonb_build_object('status', r.status), jsonb_build_object('status', p_status, 'maker', p_maker_slug), null);
end $$;

create or replace function public.admin_set_report(p_id uuid, p_status text, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare r reports;
begin
  perform private.require_admin();
  select * into r from reports where id = p_id for update;
  if r.id is null then raise exception 'Report not found'; end if;
  update reports set status = p_status::report_status, admin_note = coalesce(left(nullif(trim(p_note), ''), 500), admin_note)
   where id = p_id;
  perform private.log_admin('report', r.maker_id, r.product_id, left(r.reason, 80),
    jsonb_build_object('status', r.status), jsonb_build_object('status', p_status), p_note);
end $$;

revoke execute on function public.admin_set_maker_status(uuid, text, text), public.admin_update_maker(uuid, jsonb, text),
  public.admin_verify_maker(uuid, boolean, jsonb), public.admin_resync_maker(uuid),
  public.admin_set_product_hidden(uuid, boolean, text), public.admin_set_product_category(uuid, text, text),
  public.admin_set_recommendation(uuid, text, text), public.admin_set_report(uuid, text, text)
  from public, anon;
grant execute on function public.admin_set_maker_status(uuid, text, text), public.admin_update_maker(uuid, jsonb, text),
  public.admin_verify_maker(uuid, boolean, jsonb), public.admin_resync_maker(uuid),
  public.admin_set_product_hidden(uuid, boolean, text), public.admin_set_product_category(uuid, text, text),
  public.admin_set_recommendation(uuid, text, text), public.admin_set_report(uuid, text, text)
  to authenticated;

-- Anonymous daily counts for reports (owner decision, 14 Dec) -----------------------------------
-- Counts only: a word, a maker or a product, and the day. Never who, where or which phone.
create table daily_counts (
  day   date not null default (now() at time zone 'Africa/Nairobi')::date,
  kind  text not null check (kind in ('search', 'search_empty', 'order_tap', 'maker_view')),
  key   text not null check (length(key) between 1 and 60),
  n     int not null default 1,
  primary key (day, kind, key)
);
alter table daily_counts enable row level security;
-- Nobody reads this table directly, admins included: only the report functions below, which hide rare words.
revoke select, insert, update, delete, truncate on daily_counts from public, anon, authenticated;

create or replace function public.count_event(p_kind text, p_key text)
returns void language plpgsql security definer set search_path = public as $$
declare k text := lower(regexp_replace(trim(coalesce(p_key, '')), '\s+', ' ', 'g'));
begin
  if p_kind not in ('search', 'search_empty', 'order_tap', 'maker_view') then return; end if;
  k := left(k, 60);
  if k = '' then return; end if;
  -- Searches that look like a phone number, an email or a long number are never stored.
  if p_kind in ('search', 'search_empty') and (k ~ '[0-9]{5,}' or k ~ '@' or k ~ '^\+?[0-9 ]+$') then return; end if;
  -- Order taps and visits name a maker by its link name.
  if p_kind in ('order_tap', 'maker_view') and not exists (select 1 from makers where slug = k) then return; end if;
  insert into daily_counts (kind, key) values (p_kind, k)
  on conflict (day, kind, key) do update set n = daily_counts.n + 1;
end $$;
revoke execute on function public.count_event(text, text) from public;
grant execute on function public.count_event(text, text) to anon, authenticated;

-- Top search words for a period, hiding words fewer than 5 times searched.
create or replace function public.admin_top_searches(p_days int default 30, p_kind text default 'search')
returns table (word text, searches bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  perform private.require_admin();
  return query
    select key, sum(n)::bigint from daily_counts
     where kind = p_kind and day > (now() at time zone 'Africa/Nairobi')::date - greatest(1, least(p_days, 366))
     group by key having sum(n) >= 5 order by 2 desc, 1 limit 50;
end $$;
revoke execute on function public.admin_top_searches(int, text) from public, anon;
grant execute on function public.admin_top_searches(int, text) to authenticated;

-- Order taps and maker page visits per maker for a period (no privacy issue: these name businesses).
create or replace function public.admin_maker_counts(p_days int default 30)
returns table (maker_slug text, order_taps bigint, page_visits bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  perform private.require_admin();
  return query
    select key,
           coalesce(sum(n) filter (where kind = 'order_tap'), 0)::bigint,
           coalesce(sum(n) filter (where kind = 'maker_view'), 0)::bigint
      from daily_counts
     where kind in ('order_tap', 'maker_view')
       and day > (now() at time zone 'Africa/Nairobi')::date - greatest(1, least(p_days, 366))
     group by key order by 2 desc, 3 desc;
end $$;
revoke execute on function public.admin_maker_counts(int) from public, anon;
grant execute on function public.admin_maker_counts(int) to authenticated;

-- Buyers report a problem with a product or maker ("Report a problem" link) ----------------------
-- Through this one function only (sizes checked, ids looked up here), never by writing the table.
create or replace function public.report_problem(p_maker_slug text, p_product_public_id text, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare mk uuid; pr uuid; r text := trim(coalesce(p_reason, ''));
begin
  if length(r) < 3 then raise exception 'Tell us a little about the problem'; end if;
  if length(r) > 1000 then raise exception 'Please keep it under 1000 characters'; end if;
  select id into mk from makers where slug = p_maker_slug and status = 'active';
  if nullif(trim(p_product_public_id), '') is not null then
    select p.id, p.maker_id into pr, mk from products p
      join makers m on m.id = p.maker_id and m.status = 'active'
     where p.public_id = p_product_public_id and p.is_published;
  end if;
  if mk is null and pr is null then raise exception 'We couldn''t find that maker or product'; end if;
  insert into reports (reporter_id, product_id, maker_id, reason) values (auth.uid(), pr, mk, r);
end $$;
revoke execute on function public.report_problem(text, text, text) from public;
grant execute on function public.report_problem(text, text, text) to anon, authenticated;
drop policy if exists "anyone reports" on reports;
revoke insert, update, delete on reports from anon, authenticated;
