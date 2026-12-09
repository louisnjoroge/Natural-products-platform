-- Categories shown to buyers. Every product stays listed (makers can add and sync anything);
-- buyers only see products in categories that are switched on. For now: body, face and hair care.
alter table categories add column shown boolean not null default true;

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
join categories c on c.id = p.category_id
where p.is_published and m.status = 'active' and c.shown;
