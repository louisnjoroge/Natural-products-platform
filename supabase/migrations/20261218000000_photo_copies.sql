-- Photo copies: Asili keeps a small and a large copy of each product photo, so pages don't load
-- full-size photos from makers' websites. The copies are made by the website's server (with the
-- sync token) and kept in the hosting's file storage. A copy only counts while it was made from the
-- photo the product shows now; when a maker changes the photo, the original is shown until a new
-- copy exists.

alter table products
  add column if not exists photo_small    text,
  add column if not exists photo_large    text,
  add column if not exists photo_of       text,         -- the photo address the copies were made from
  add column if not exists photo_tries    int not null default 0,
  add column if not exists photo_tried_at timestamptz;

-- Only the photo tool can set the copies: never a maker's page.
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
  if new.availability_confirmed_at > now() then new.availability_confirmed_at := now(); end if;
  return new;
end $$;

-- Buyer pages: the copies, only while they match the photo shown now (new columns go last).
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
  (p.source <> 'website' or p.concerns_by_maker) as concerns_from_maker,
  case when p.photo_of = p.image_url then p.photo_small end as photo_small,
  case when p.photo_of = p.image_url then p.photo_large end as photo_large
from products p
join makers m on m.id = p.maker_id
join categories c on c.id = p.category_id
where p.is_published and m.status = 'active' and c.shown and p.public_id is not null;

-- The website's server proves itself with the sync token (only its fingerprint is stored here).
create or replace function private.require_sync_token(p_token text) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  if p_token is null or not exists (
    select 1 from private.sync_secrets
     where name = 'website_sync' and token_sha256 = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
  ) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
end $$;
revoke execute on function private.require_sync_token(text) from public;

-- Hands out up to p_limit photos that need copies, shown products first, and marks them as being
-- worked on for 10 minutes so two servers don't do the same photo. A photo that failed 3 times is
-- tried again after a week.
create or replace function public.photo_queue(p_token text, p_limit int default 20)
returns table (product_id uuid, image_url text)
language plpgsql security definer set search_path = public, extensions as $$
#variable_conflict use_column
begin
  perform private.require_sync_token(p_token);
  return query
  with picked as (
    select p.id from products p
     where p.image_url ~ '^https?://'
       and p.photo_of is distinct from p.image_url
       and (p.photo_tried_at is null or p.photo_tried_at < now() - interval '10 minutes')
       and (p.photo_tries < 3 or p.photo_tried_at < now() - interval '7 days')
     order by p.is_published desc, p.photo_tried_at nulls first, p.created_at
     limit least(greatest(coalesce(p_limit, 20), 1), 50)
     for update skip locked
  )
  update products p set photo_tried_at = now()
    from picked where p.id = picked.id
  returning p.id, p.image_url;
end $$;

-- Saves the copies, if the product still shows the photo they were made from. Copies must live in
-- the hosting's photo storage, under photos/.
create or replace function public.photo_saved(p_token text, p_product uuid, p_source text, p_small text, p_large text)
returns boolean
language plpgsql security definer set search_path = public, extensions as $$
declare pattern constant text := '^https://[a-z0-9]+\.public\.blob\.vercel-storage\.com/photos/[A-Za-z0-9._-]+\.webp$';
begin
  perform private.require_sync_token(p_token);
  if p_small !~ pattern or p_large !~ pattern then
    raise exception 'copies must be in Asili''s photo storage';
  end if;
  update products set photo_small = p_small, photo_large = p_large, photo_of = p_source,
                      photo_tries = 0, photo_tried_at = now()
   where id = p_product and image_url = p_source;
  return found;
end $$;

-- A photo that couldn't be copied (site down, not a photo, too big): the original stays in use.
create or replace function public.photo_failed(p_token text, p_product uuid, p_source text)
returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform private.require_sync_token(p_token);
  update products set photo_tries = photo_tries + 1, photo_tried_at = now()
   where id = p_product and image_url = p_source;
end $$;

-- Daily clean-up: once a day, hands out every copy still in use, so copies of deleted products,
-- departed makers and replaced photos can be removed. Other calls that day get null.
create table if not exists private.photo_cleanup (id int primary key default 1 check (id = 1), last_at timestamptz);
insert into private.photo_cleanup (id, last_at) values (1, null) on conflict do nothing;

create or replace function public.photo_cleanup_claim(p_token text)
returns text[]
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform private.require_sync_token(p_token);
  update private.photo_cleanup set last_at = now()
   where id = 1 and (last_at is null or last_at < now() - interval '23 hours');
  if not found then return null; end if;
  return coalesce((select array_agg(u) from (
    select photo_small as u from products where photo_small is not null
    union select photo_large from products where photo_large is not null) x), '{}');
end $$;

revoke execute on function public.photo_queue(text, int), public.photo_saved(text, uuid, text, text, text),
  public.photo_failed(text, uuid, text), public.photo_cleanup_claim(text) from public, authenticated;
grant execute on function public.photo_queue(text, int), public.photo_saved(text, uuid, text, text, text),
  public.photo_failed(text, uuid, text), public.photo_cleanup_claim(text) to anon;
