-- Asili — initial database schema
-- Target: Supabase (PostgreSQL 15+). Also runs on plain PostgreSQL for tests
-- when db/tests/stub_supabase.sql is loaded first.
--
-- Design rules baked in here (see docs/product-brief.md):
--   * Aggregator only: no stock held by Asili, no money held for maker sales.
--   * Buyers see a maker's AREA, never an exact address. Map points are approximate.
--   * Availability is Available / Low / Out / Ask maker, not exact counts.
--     Listings not confirmed for 5 days show as "Ask maker".
--   * Orders are confirmed by the MAKER matching the buyer's M-Pesa code.
--   * Reviews only from buyers with a confirmed order.
--   * Circles need both sides to approve.
--   * Wording: the app SUGGESTS "helps with" wording but never forces it. Each maker
--     owns their words and accepts responsibility for their page once, at sign-up.

create extension if not exists pg_trgm;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type user_role         as enum ('buyer', 'maker', 'admin');
create type maker_status      as enum ('unclaimed', 'active', 'paused', 'suspended');
create type maker_plan        as enum ('listing', 'pro');
create type availability      as enum ('available', 'low', 'out', 'ask');
create type product_source    as enum ('manual', 'website', 'instagram', 'helper');
create type circle_member_status as enum ('invited', 'active', 'declined', 'left');
create type order_status      as enum ('placed', 'payment_claimed', 'confirmed', 'payment_not_received', 'fulfilled', 'cancelled');
create type delivery_method   as enum ('pickup', 'maker_rider', 'courier_partner');
create type recommendation_status as enum ('new', 'invited', 'joined', 'declined');
create type where_found       as enum ('instagram', 'whatsapp', 'website', 'market_stall', 'shop', 'other');
create type connection_status as enum ('pending', 'active', 'failed', 'disconnected');
create type etims_status      as enum ('not_sent', 'pending', 'accepted', 'rejected');
create type report_status     as enum ('open', 'reviewing', 'actioned', 'dismissed');
create type location_kind     as enum ('pickup', 'shop');

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- Great-circle distance in km (good enough for city-scale "nearest maker").
-- PostGIS can replace this later without changing callers.
create or replace function distance_km(lat1 double precision, lng1 double precision,
                                       lat2 double precision, lng2 double precision)
returns double precision
language sql immutable parallel safe as $$
  select 6371.0 * 2 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2) +
    cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)
  ))
$$;

-- Normalise text for search (lower-case, no nulls). Immutable so it can be indexed.
create or replace function norm(t text) returns text
language sql immutable parallel safe as $$
  select lower(coalesce(t, ''))
$$;

-- ---------------------------------------------------------------------------
-- People
-- ---------------------------------------------------------------------------
create table profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  phone        text unique,
  display_name text,
  role         user_role not null default 'buyer',
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Places, categories, concerns
-- ---------------------------------------------------------------------------
create table areas (
  id      serial primary key,
  name    text not null unique,      -- e.g. 'Kilimani'
  city    text not null default 'Nairobi',
  lat     double precision not null, -- centre of the area
  lng     double precision not null
);

create table categories (
  id    serial primary key,
  slug  text not null unique,
  name  text not null
);

-- What buyers search for when they know the problem, not the product.
-- synonyms include everyday English, Swahili and Sheng phrasing.
create table concerns (
  id          serial primary key,
  slug        text not null unique,
  name        text not null,              -- 'Dry, itchy scalp'
  synonyms    text[] not null default '{}',
  see_doctor_note boolean not null default false  -- show a stronger "see a doctor" note
);

-- ---------------------------------------------------------------------------
-- Makers
-- ---------------------------------------------------------------------------
create table makers (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid references profiles (id) on delete set null,  -- null while unclaimed
  slug          text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  business_name text not null,
  tagline       text,
  about         text,
  area_id       int not null references areas (id),
  -- Approximate point only (area centre + small offset). Never an exact address.
  approx_lat    double precision not null,
  approx_lng    double precision not null,
  whatsapp      text,
  instagram     text,
  facebook      text,
  website_url   text,
  brand_color   text check (brand_color is null or brand_color ~ '^#[0-9A-Fa-f]{6}$'),
  till_number   text,                -- M-Pesa Buy Goods Till; buyers pay this directly
  delivers_countrywide boolean not null default false,  -- shown to buyers outside their area too
  -- Maker accepted: "I'm responsible for my products and what my page says."
  terms_accepted_at timestamptz,
  status        maker_status not null default 'unclaimed',
  plan          maker_plan not null default 'listing',
  verified_at   timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index makers_area_idx on makers (area_id);
create index makers_name_trgm on makers using gin (norm(business_name) gin_trgm_ops);
create trigger makers_updated before update on makers for each row execute function set_updated_at();

-- Pickup points and physical shops. These are public business places, so unlike a
-- maker's home they are shown at their real location.
create table maker_locations (
  id         uuid primary key default gen_random_uuid(),
  maker_id   uuid not null references makers (id) on delete cascade,
  kind       location_kind not null,
  name       text not null,                 -- e.g. 'Kilimani pickup point'
  address    text,                          -- street / building / landmark
  area_id    int references areas (id),
  lat        double precision not null,
  lng        double precision not null,
  hours      text,                          -- e.g. 'Mon–Sat 9am–6pm'
  created_at timestamptz not null default now()
);
create index maker_locations_maker_idx on maker_locations (maker_id);

-- Distance from a buyer to a maker: the nearest of the maker's approximate area point,
-- pickup points and shops.
create or replace function maker_distance_km(p_maker uuid, p_lat double precision, p_lng double precision)
returns double precision
language sql stable as $$
  select min(d) from (
    select distance_km(p_lat, p_lng, m.approx_lat, m.approx_lng) as d from makers m where m.id = p_maker
    union all
    select distance_km(p_lat, p_lng, l.lat, l.lng) from maker_locations l where l.maker_id = p_maker
  ) x
$$;

-- Unique, URL-safe shop link from a business name: "Vera's Botanicals" -> "veras-botanicals",
-- adding -2, -3 ... if taken. Fixes the earlier draft where two makers with the same
-- name would silently merge into one record.
create or replace function make_maker_slug(name text) returns text
language plpgsql as $$
declare
  base text := trim(both '-' from regexp_replace(norm(replace(name, '''', '')), '[^a-z0-9]+', '-', 'g'));
  candidate text;
  n int := 1;
begin
  if base = '' then base := 'maker'; end if;
  base := left(base, 60);
  candidate := base;
  while exists (select 1 from makers where slug = candidate) loop
    n := n + 1;
    candidate := base || '-' || n;
  end loop;
  return candidate;
end $$;

-- ---------------------------------------------------------------------------
-- Products
-- ---------------------------------------------------------------------------
create table products (
  id            uuid primary key default gen_random_uuid(),
  maker_id      uuid not null references makers (id) on delete cascade,
  category_id   int references categories (id),
  name          text not null,
  description   text,
  how_to_use    text,
  ingredients   text,
  free_from     text[] not null default '{}',   -- e.g. {paraben-free, sulphate-free}
  price_kes     numeric(10, 2) not null check (price_kes >= 0),  -- lowest price ("from")
  price_max_kes numeric(10, 2) check (price_max_kes is null or price_max_kes >= price_kes),
  sizes         text[] not null default '{}',                       -- e.g. {212ml, 330ml}
  image_url     text,
  availability  availability not null default 'ask',
  availability_confirmed_at timestamptz not null default now(),
  stock_count   int check (stock_count is null or stock_count >= 0), -- optional, maker's own use
  is_published  boolean not null default false,
  source        product_source not null default 'manual',
  source_url    text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  search_doc    tsvector generated always as (
    setweight(to_tsvector('simple', norm(name)), 'A') ||
    setweight(to_tsvector('simple', norm(coalesce(ingredients, ''))), 'B') ||
    setweight(to_tsvector('simple', norm(coalesce(description, ''))), 'C')
  ) stored
);
create index products_maker_idx on products (maker_id);
create index products_search_idx on products using gin (search_doc);
create index products_name_trgm on products using gin (norm(name) gin_trgm_ops);
create trigger products_updated before update on products for each row execute function set_updated_at();

-- A product can only go live once its maker has accepted responsibility for their page.
create or replace function products_need_maker_terms() returns trigger
language plpgsql as $$
begin
  if new.is_published and not exists (
    select 1 from makers where id = new.maker_id and terms_accepted_at is not null
  ) then
    raise exception 'The maker must accept responsibility for their page before publishing';
  end if;
  return new;
end $$;
create trigger products_terms before insert or update of is_published on products
  for each row execute function products_need_maker_terms();

-- When a maker changes availability, record that they confirmed it now.
create or replace function touch_availability() returns trigger
language plpgsql as $$
begin
  if new.availability is distinct from old.availability then
    new.availability_confirmed_at := now();
  end if;
  return new;
end $$;
create trigger products_availability before update of availability on products
  for each row execute function touch_availability();

-- Which concerns a product helps with (chosen/approved by the maker).
create table product_concerns (
  product_id uuid not null references products (id) on delete cascade,
  concern_id int  not null references concerns (id) on delete cascade,
  primary key (product_id, concern_id)
);

-- What buyers see: stale "available/low" (not confirmed in 5 days) becomes "ask".
create or replace view public_products as
select
  p.id, p.maker_id, p.category_id, p.name, p.description, p.how_to_use,
  p.ingredients, p.free_from, p.price_kes, p.price_max_kes, p.sizes, p.image_url,
  p.source, p.source_url, p.created_at,
  case
    when p.availability in ('available', 'low')
         and p.availability_confirmed_at < now() - interval '5 days' then 'ask'::availability
    else p.availability
  end as availability,
  m.slug as maker_slug, m.business_name as maker_name, m.area_id,
  m.approx_lat, m.approx_lng, m.delivers_countrywide, (m.verified_at is not null) as maker_verified
from products p
join makers m on m.id = p.maker_id
where p.is_published and m.status = 'active';

-- ---------------------------------------------------------------------------
-- Circles: makers who cover each other's sold-out items. Both sides approve.
-- ---------------------------------------------------------------------------
create table circles (
  id         uuid primary key default gen_random_uuid(),
  name       text,
  created_by uuid not null references makers (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table circle_members (
  circle_id     uuid not null references circles (id) on delete cascade,
  maker_id      uuid not null references makers (id) on delete cascade,
  status        circle_member_status not null default 'invited',
  offers_cover  boolean not null default true,  -- my products can be offered when partners are out
  accepts_cover boolean not null default true,  -- partners' products can be offered when I'm out
  invited_by    uuid references makers (id),
  responded_at  timestamptz,
  primary key (circle_id, maker_id)
);

-- Partners who can cover `p_maker` for products in the same category, nearest first.
create or replace function circle_cover(p_product uuid, p_lat double precision, p_lng double precision)
returns table (product_id uuid, maker_id uuid, maker_name text, name text,
               price_kes numeric, availability availability, distance_km double precision)
language sql stable as $$
  with src as (
    select p.maker_id, p.category_id from products p where p.id = p_product
  ), partners as (
    select distinct them.maker_id
    from src
    join circle_members me   on me.maker_id = src.maker_id and me.status = 'active' and me.accepts_cover
    join circle_members them on them.circle_id = me.circle_id and them.maker_id <> me.maker_id
                             and them.status = 'active' and them.offers_cover
  )
  select pp.id, pp.maker_id, pp.maker_name, pp.name, pp.price_kes, pp.availability,
         maker_distance_km(pp.maker_id, p_lat, p_lng)
  from public_products pp
  join partners on partners.maker_id = pp.maker_id
  join src on src.category_id is not distinct from pp.category_id
  where pp.availability in ('available', 'low')
  order by 7
  limit 3
$$;

-- ---------------------------------------------------------------------------
-- Buyers: follows, recommendations
-- ---------------------------------------------------------------------------
create table follows (
  buyer_id   uuid not null references profiles (id) on delete cascade,
  maker_id   uuid not null references makers (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (buyer_id, maker_id)
);

create table recommendations (
  id              uuid primary key default gen_random_uuid(),
  recommended_by  uuid references profiles (id) on delete set null,
  maker_name      text not null,
  where_found     where_found not null default 'other',
  handle_or_link  text,
  makes           text[] not null default '{}',
  credit_me       boolean not null default true,  -- "tell them it was me"
  status          recommendation_status not null default 'new',
  joined_maker_id uuid references makers (id),
  created_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Orders: buyer pays the maker directly; maker confirms the M-Pesa code.
-- Asili never holds the money.
-- ---------------------------------------------------------------------------
create table orders (
  id                  uuid primary key default gen_random_uuid(),
  buyer_id            uuid references profiles (id) on delete set null,
  buyer_phone         text,
  maker_id            uuid not null references makers (id),
  referred_by_maker_id uuid references makers (id),   -- set when a Circle partner covered
  status              order_status not null default 'placed',
  delivery            delivery_method not null default 'pickup',
  delivery_fee_kes    numeric(10, 2) not null default 0 check (delivery_fee_kes >= 0),
  total_kes           numeric(10, 2) not null default 0 check (total_kes >= 0),
  mpesa_code          text check (mpesa_code is null or mpesa_code ~ '^[A-Z0-9]{8,12}$'),
  payment_claimed_at  timestamptz,
  maker_decided_at    timestamptz,
  created_at          timestamptz not null default now()
);
create index orders_maker_idx on orders (maker_id, created_at desc);
create index orders_buyer_idx on orders (buyer_id, created_at desc);

create table order_items (
  order_id       uuid not null references orders (id) on delete cascade,
  product_id     uuid not null references products (id),
  qty            int not null check (qty > 0),
  unit_price_kes numeric(10, 2) not null check (unit_price_kes >= 0),
  primary key (order_id, product_id)
);

-- Buyer: "I've paid" with the M-Pesa code.
create or replace function claim_payment(p_order uuid, p_code text) returns orders
language plpgsql as $$
declare o orders;
begin
  update orders
     set mpesa_code = upper(trim(p_code)), status = 'payment_claimed', payment_claimed_at = now()
   where id = p_order and status in ('placed', 'payment_not_received')
  returning * into o;
  if o.id is null then raise exception 'Order % cannot take a payment code now', p_order; end if;
  return o;
end $$;

-- Maker: Received / Not received. The maker's word decides.
create or replace function maker_decide_payment(p_order uuid, p_received boolean) returns orders
language plpgsql as $$
declare o orders;
begin
  update orders
     set status = case when p_received then 'confirmed'::order_status else 'payment_not_received'::order_status end,
         maker_decided_at = now()
   where id = p_order and status = 'payment_claimed'
  returning * into o;
  if o.id is null then raise exception 'Order % has no payment claim to decide on', p_order; end if;
  return o;
end $$;

-- ---------------------------------------------------------------------------
-- Reviews: only after a confirmed order, one per order and product.
-- ---------------------------------------------------------------------------
create table reviews (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid not null references orders (id) on delete cascade,
  product_id uuid not null references products (id) on delete cascade,
  buyer_id   uuid references profiles (id) on delete set null,
  rating     int not null check (rating between 1 and 5),
  body       text,
  created_at timestamptz not null default now(),
  unique (order_id, product_id)
);

create or replace function reviews_need_confirmed_order() returns trigger
language plpgsql as $$
begin
  if not exists (
    select 1 from orders o join order_items i on i.order_id = o.id
    where o.id = new.order_id and i.product_id = new.product_id
      and o.status in ('confirmed', 'fulfilled')
  ) then
    raise exception 'Reviews are only for products in a confirmed order';
  end if;
  return new;
end $$;
create trigger reviews_check before insert on reviews for each row execute function reviews_need_confirmed_order();

-- ---------------------------------------------------------------------------
-- Maker tools: website connection (with consent), subscriptions, eTIMS invoices
-- ---------------------------------------------------------------------------
create table website_connections (
  id             uuid primary key default gen_random_uuid(),
  maker_id       uuid not null references makers (id) on delete cascade,
  url            text not null,
  consent_text   text not null,         -- exact wording the maker agreed to
  consent_at     timestamptz not null default now(),
  status         connection_status not null default 'pending',
  last_synced_at timestamptz,
  disconnected_at timestamptz
);

create table subscriptions (
  id                 uuid primary key default gen_random_uuid(),
  maker_id           uuid not null references makers (id) on delete cascade,
  plan               maker_plan not null,
  current_period_end date not null,
  mpesa_reference    text,
  created_at         timestamptz not null default now()
);

create table invoices (
  id               uuid primary key default gen_random_uuid(),
  maker_id         uuid not null references makers (id) on delete cascade,
  number           text not null,
  order_id         uuid references orders (id),
  customer_name    text not null,
  customer_phone   text,
  customer_kra_pin text,
  total_kes        numeric(10, 2) not null default 0,
  etims_status     etims_status not null default 'not_sent',
  etims_reference  text,
  created_at       timestamptz not null default now(),
  unique (maker_id, number)
);

create table invoice_items (
  invoice_id     uuid not null references invoices (id) on delete cascade,
  product_id     uuid references products (id),
  description    text not null,
  qty            int not null check (qty > 0),
  unit_price_kes numeric(10, 2) not null check (unit_price_kes >= 0)
);

-- Next invoice number per maker (INV-2026-0001 ...), safe when two are created at once.
create or replace function next_invoice_number(p_maker uuid) returns text
language plpgsql as $$
declare n int;
begin
  perform pg_advisory_xact_lock(hashtext(p_maker::text));
  select count(*) + 1 into n from invoices
   where maker_id = p_maker and number like 'INV-' || to_char(now(), 'YYYY') || '-%';
  return 'INV-' || to_char(now(), 'YYYY') || '-' || lpad(n::text, 4, '0');
end $$;

-- ---------------------------------------------------------------------------
-- Trust & safety, feature switches
-- ---------------------------------------------------------------------------
create table reports (
  id          uuid primary key default gen_random_uuid(),
  reporter_id uuid references profiles (id) on delete set null,
  product_id  uuid references products (id) on delete cascade,
  maker_id    uuid references makers (id) on delete cascade,
  reason      text not null,
  status      report_status not null default 'open',
  created_at  timestamptz not null default now(),
  check (product_id is not null or maker_id is not null)
);

create table feature_flags (
  key     text primary key,
  enabled boolean not null default false,
  note    text
);
insert into feature_flags (key, enabled, note) values
  ('get_it_for_me', false, 'Built; hidden until buyers and makers trust the platform');

-- ---------------------------------------------------------------------------
-- Search: by product words OR by concern ("my scalp is dry and itchy").
-- Concern matches rank first, then text relevance, then distance.
-- Sold-out items are left out; "ask maker" items stay in.
-- ---------------------------------------------------------------------------
create or replace function detect_concerns(q text) returns setof concerns
language sql stable as $$
  select c.* from concerns c
  where exists (
    select 1 from unnest(array_append(c.synonyms, c.name)) s
    where norm(q) like '%' || norm(s) || '%'
       or similarity(norm(q), norm(s)) > 0.45
  )
$$;

-- Turn free text into an "any of these words" query, skipping filler words.
create or replace function words_query(q text) returns tsquery
language sql immutable as $$
  -- Returns null when nothing usable is left; callers treat null as "no text match".
  select to_tsquery('simple', string_agg(w || ':*', ' | '))
    from unnest(regexp_split_to_array(norm(q), '[^a-z0-9]+')) w
   where length(w) >= 3
     and w not in ('and','the','for','with','my','is','are','ni','na','ya','wa','kwa','sana','very','have','has')
$$;

create or replace function search_products(
  q text, p_lat double precision, p_lng double precision,
  p_radius_km double precision default 15, p_limit int default 30)
returns table (
  product_id uuid, name text, maker_slug text, maker_name text, price_kes numeric,
  availability availability, distance_km double precision,
  matched_concern text, score real, delivers_countrywide boolean)
language sql stable as $$
  with found as (select id, name from detect_concerns(q)),
  wq as (select words_query(q) as tsq),
  cand as (
    select pp.*,
           (select f.name from product_concerns pc join found f on f.id = pc.concern_id
             where pc.product_id = pp.id limit 1) as concern_name,
           coalesce(p.search_doc @@ wq.tsq, false) as text_match,
           coalesce(ts_rank(p.search_doc, wq.tsq), 0) as text_rank,
           similarity(norm(pp.name), norm(q)) as name_sim
    from public_products pp
    join products p on p.id = pp.id
    cross join wq
    where pp.availability <> 'out'
  )
  select id, name, maker_slug, maker_name, price_kes, availability,
         maker_distance_km(maker_id, p_lat, p_lng) as distance_km,
         concern_name,
         (case when concern_name is not null then 1.0 else 0 end
          + case when text_match then text_rank else 0 end + name_sim)::real as score,
         delivers_countrywide
  from cand
  where (concern_name is not null or text_match or name_sim > 0.3)
    and (maker_distance_km(maker_id, p_lat, p_lng) <= p_radius_km or delivers_countrywide)
  -- Nearby makers first; makers further away who deliver countrywide follow.
  order by (maker_distance_km(maker_id, p_lat, p_lng) <= p_radius_km) desc,
           (concern_name is not null) desc,
           (case when text_match then text_rank else 0 end + name_sim) desc, 7 asc
  limit p_limit
$$;

-- ---------------------------------------------------------------------------
-- Row level security (Supabase). Public can read live listings; owners manage their own.
-- ---------------------------------------------------------------------------
alter table profiles            enable row level security;
alter table makers              enable row level security;
alter table products            enable row level security;
alter table product_concerns    enable row level security;
alter table circles             enable row level security;
alter table circle_members      enable row level security;
alter table follows             enable row level security;
alter table recommendations     enable row level security;
alter table orders              enable row level security;
alter table order_items         enable row level security;
alter table reviews             enable row level security;
alter table website_connections enable row level security;
alter table subscriptions       enable row level security;
alter table invoices            enable row level security;
alter table invoice_items       enable row level security;
alter table reports             enable row level security;
alter table feature_flags       enable row level security;
alter table areas               enable row level security;
alter table maker_locations     enable row level security;
alter table categories          enable row level security;
alter table concerns            enable row level security;

create policy "read reference data" on areas      for select using (true);
create policy "read reference data" on categories for select using (true);
create policy "read reference data" on concerns   for select using (true);
create policy "read flags"          on feature_flags for select using (true);
create policy "public locations" on maker_locations for select
  using (maker_id in (select id from makers where status = 'active') or maker_id in (select id from makers where owner_id = auth.uid()));
create policy "owner manages locations" on maker_locations for all
  using (maker_id in (select id from makers where owner_id = auth.uid()))
  with check (maker_id in (select id from makers where owner_id = auth.uid()));

create policy "own profile" on profiles for all using (id = auth.uid()) with check (id = auth.uid());

create policy "public makers" on makers for select using (status = 'active' or owner_id = auth.uid());
create policy "owner edits maker" on makers for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "maker signs up" on makers for insert with check (owner_id = auth.uid());

create policy "public products" on products for select
  using (is_published or maker_id in (select id from makers where owner_id = auth.uid()));
create policy "owner manages products" on products for all
  using (maker_id in (select id from makers where owner_id = auth.uid()))
  with check (maker_id in (select id from makers where owner_id = auth.uid()));

create policy "public product concerns" on product_concerns for select using (true);
create policy "owner tags concerns" on product_concerns for all
  using (product_id in (select p.id from products p join makers m on m.id = p.maker_id where m.owner_id = auth.uid()))
  with check (product_id in (select p.id from products p join makers m on m.id = p.maker_id where m.owner_id = auth.uid()));

create policy "own follows" on follows for all using (buyer_id = auth.uid()) with check (buyer_id = auth.uid());
create policy "anyone recommends" on recommendations for insert with check (recommended_by is null or recommended_by = auth.uid());
create policy "see own recommendations" on recommendations for select using (recommended_by = auth.uid());

create policy "buyer or maker sees order" on orders for select
  using (buyer_id = auth.uid() or maker_id in (select id from makers where owner_id = auth.uid()));
create policy "buyer places order" on orders for insert with check (buyer_id = auth.uid());
create policy "order items follow order" on order_items for select
  using (order_id in (select id from orders));

create policy "public reviews" on reviews for select using (true);
create policy "buyer writes review" on reviews for insert with check (buyer_id = auth.uid());

create policy "maker's own tools" on website_connections for all
  using (maker_id in (select id from makers where owner_id = auth.uid()))
  with check (maker_id in (select id from makers where owner_id = auth.uid()));
create policy "maker's own subscription" on subscriptions for select
  using (maker_id in (select id from makers where owner_id = auth.uid()));
create policy "maker's own invoices" on invoices for all
  using (maker_id in (select id from makers where owner_id = auth.uid()))
  with check (maker_id in (select id from makers where owner_id = auth.uid()));
create policy "maker's own invoice items" on invoice_items for all
  using (invoice_id in (select id from invoices))
  with check (invoice_id in (select id from invoices));

create policy "anyone reports" on reports for insert with check (reporter_id is null or reporter_id = auth.uid());

-- Circles: members see their circles and fellow members. A security-definer helper
-- avoids the policy on circle_members referring to itself (infinite recursion).
create or replace function my_circle_ids() returns setof uuid
language sql stable security definer set search_path = public as $$
  select cm.circle_id from circle_members cm join makers m on m.id = cm.maker_id
  where m.owner_id = auth.uid()
$$;
create policy "members see circles" on circles for select using (id in (select my_circle_ids()));
create policy "members see members" on circle_members for select using (circle_id in (select my_circle_ids()));
create policy "maker answers own invite" on circle_members for update
  using (maker_id in (select id from makers where owner_id = auth.uid()))
  with check (maker_id in (select id from makers where owner_id = auth.uid()));
