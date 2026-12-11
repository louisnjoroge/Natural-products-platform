-- Audit fixes 13, 14 and part of 20 (owner decisions).
--
-- 13. Products read from a maker's website no longer go live by themselves: new ones wait for the
--     maker's OK, unless the maker chose "publish new products from my website automatically".
--     A product the maker hid stays hidden at the next sync. The "helps with" that Asili guesses
--     from the description is kept apart from the maker's own choice, so buyer pages can say whose
--     it is; once the maker edits it, the sync stops changing it.
-- 14. Sample makers (made up for testing) are never "Verified".
-- 20. Products of a suspended maker can't be read by visitors, even from the base table; a maker
--     can't date their stock check in the future.

-- 13 -------------------------------------------------------------------------------------------
alter table makers add column auto_publish_website boolean not null default false;
alter table products add column hidden_reason text
  check (hidden_reason is null or hidden_reason in ('awaiting_approval', 'not_on_site', 'maker_hidden'));
alter table products add column concerns_by_maker boolean not null default false;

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
            m.auto_publish_website,                                             -- new: the maker decides
            case when m.auto_publish_website then null else 'awaiting_approval' end,
            'website', item->>'url', ext, m.slug || '-' || ext)
    on conflict (maker_id, external_id) do update set
      category_id = excluded.category_id, name = excluded.name, description = excluded.description,
      ingredients = excluded.ingredients, price_kes = excluded.price_kes, price_max_kes = excluded.price_max_kes,
      sizes = excluded.sizes, size_prices = excluded.size_prices, image_url = excluded.image_url, availability = excluded.availability,
      availability_confirmed_at = now(), source_url = excluded.source_url,
      -- back on the website: shown again only if it was hidden for being missing
      is_published  = case when products.hidden_reason = 'not_on_site' then true else products.is_published end,
      hidden_reason = case when products.hidden_reason = 'not_on_site' then null else products.hidden_reason end
    returning id, concerns_by_maker into pid, by_maker;

    -- Asili's guess at "helps with", only while the maker hasn't chosen their own.
    if not by_maker then
      delete from product_concerns where product_id = pid;
      insert into product_concerns (product_id, concern_id)
        select pid, c.id from concerns c
         where c.slug in (select jsonb_array_elements_text(coalesce(item->'concerns', '[]'::jsonb)));
    end if;

    seen := seen || ext;
    n := n + 1;
  end loop;

  -- Products no longer on the maker's website are hidden (kept, so links can come back).
  -- An empty read (site down, blocked) never hides anything.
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

-- Buyer pages: say whose "helps with" it is.
create or replace view catalog_products with (security_invoker = true) as
select
  p.public_id as id, m.slug as maker_slug, c.slug as category, p.name,
  coalesce(p.description, '') as description, coalesce(p.how_to_use, '') as how_to_use,
  coalesce(p.ingredients, '') as ingredients, p.free_from, p.price_kes, p.price_max_kes,
  p.sizes, p.image_url, p.source_url, p.availability, p.availability_confirmed_at,
  coalesce((select array_agg(co.slug order by co.slug)
              from product_concerns pc join concerns co on co.id = pc.concern_id
             where pc.product_id = p.id), '{}') as concerns,
  p.size_prices,
  (p.source <> 'website' or p.concerns_by_maker) as concerns_from_maker
from products p
join makers m on m.id = p.maker_id
join categories c on c.id = p.category_id
where p.is_published and m.status = 'active' and c.shown and p.public_id is not null;

-- Makers can't change where a product came from, and can't date a stock check in the future.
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
  else
    new.public_id := old.public_id; new.source := old.source; new.external_id := old.external_id;
    new.maker_id := old.maker_id;
  end if;
  if new.availability_confirmed_at > now() then new.availability_confirmed_at := now(); end if;
  return new;
end $$;

-- 14 -------------------------------------------------------------------------------------------
update makers set verified_at = null where data_origin = 'sample';

-- 20 -------------------------------------------------------------------------------------------
drop policy if exists "public products" on products;
create policy "public products" on products for select
  using ((is_published and maker_id in (select id from makers where status = 'active'))
         or maker_id in (select id from makers where owner_id = auth.uid()));
