-- Makers whose products come from their own website are stored in the database, so pages
-- load instantly; the app refreshes them from the website in the background (at most hourly).

alter table makers
  add column synced_from    text,                              -- e.g. 'liafro.com'
  add column test_listing   boolean not null default false,    -- labelled "Test listing" in the app
  add column last_synced_at timestamptz;

alter table products
  add column public_id   text unique,   -- stable id used in links, e.g. 'liafro-11403'
  add column external_id text;          -- the product's id on the maker's own website
create unique index products_maker_external_idx on products (maker_id, external_id);

-- What the app reads: one row per product buyers can see, with everything a page needs.
create view catalog_products with (security_invoker = true) as
select
  p.public_id as id, m.slug as maker_slug, c.slug as category, p.name,
  coalesce(p.description, '') as description, coalesce(p.how_to_use, '') as how_to_use,
  coalesce(p.ingredients, '') as ingredients, p.free_from, p.price_kes, p.price_max_kes,
  p.sizes, p.image_url, p.source_url, p.availability, p.availability_confirmed_at,
  coalesce((select array_agg(co.slug order by co.slug)
              from product_concerns pc join concerns co on co.id = pc.concern_id
             where pc.product_id = p.id), '{}') as concerns
from products p
join makers m on m.id = p.maker_id
join categories c on c.id = p.category_id
where p.is_published and m.status = 'active' and c.shown and p.public_id is not null;

-- The sync "door": only callers holding the sync token (kept in Vercel, never in code) can
-- write a synced maker's products. The token itself is never stored, only its fingerprint.
create table private.sync_secrets (
  name          text primary key,
  token_sha256  text not null
);
alter table private.sync_secrets enable row level security;
revoke all on private.sync_secrets from anon, authenticated;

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
                          sizes, image_url, availability, availability_confirmed_at, is_published,
                          source, source_url, external_id, public_id)
    values (m.id,
            (select id from categories where slug = item->>'category'),
            left(coalesce(item->>'name', 'Product'), 200),
            left(item->>'description', 2000),
            left(item->>'ingredients', 600),
            price, pmax,
            coalesce(array(select jsonb_array_elements_text(coalesce(item->'sizes', '[]'::jsonb))), '{}'),
            item->>'imageUrl',
            (case when coalesce((item->>'inStock')::boolean, true) then 'available' else 'out' end)::availability,
            now(), true, 'website', item->>'url', ext, m.slug || '-' || ext)
    on conflict (maker_id, external_id) do update set
      category_id = excluded.category_id, name = excluded.name, description = excluded.description,
      ingredients = excluded.ingredients, price_kes = excluded.price_kes, price_max_kes = excluded.price_max_kes,
      sizes = excluded.sizes, image_url = excluded.image_url, availability = excluded.availability,
      availability_confirmed_at = now(), is_published = true, source_url = excluded.source_url
    returning id into pid;

    delete from product_concerns where product_id = pid;
    insert into product_concerns (product_id, concern_id)
      select pid, c.id from concerns c
       where c.slug in (select jsonb_array_elements_text(coalesce(item->'concerns', '[]'::jsonb)));

    seen := seen || ext;
    n := n + 1;
  end loop;

  -- Products no longer on the maker's website are hidden (kept, so links can come back).
  -- An empty read (site down, blocked) never hides anything.
  if n > 0 then
    update products set is_published = false
     where maker_id = m.id and source = 'website' and external_id is not null and not (external_id = any(seen));
  end if;

  update makers set last_synced_at = now() where id = m.id;
  return n;
end $$;
