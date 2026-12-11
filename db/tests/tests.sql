-- Database tests. Each block raises an error (and fails the check) if a rule is broken.
\set ON_ERROR_STOP on
\set QUIET on

-- Kilimani buyer location used throughout
\set lat -1.2895
\set lng 36.7850

-- 1. Concern search: "my scalp is dry and itchy" finds scalp products, concern matches first.
do $$
declare r record; n int;
begin
  select count(*) into n from search_products('my scalp is dry and itchy', -1.2895, 36.7850);
  if n < 3 then raise exception 'concern search: expected >= 3 results, got %', n; end if;
  select * into r from search_products('my scalp is dry and itchy', -1.2895, 36.7850) limit 1;
  if r.matched_concern is distinct from 'Dry, itchy scalp' then
    raise exception 'concern search: first result should match the concern, got %', r.matched_concern;
  end if;
end $$;

-- 2. Swahili / everyday phrasing is understood.
do $$
begin
  if not exists (select 1 from detect_concerns('ngozi kavu sana') where slug = 'very-dry-skin') then
    raise exception 'detect_concerns should map "ngozi kavu" to very dry skin';
  end if;
end $$;

-- 3. Product-word search still works and sold-out items are hidden.
do $$
declare n int;
begin
  select count(*) into n from search_products('goat milk soap', -1.2895, 36.7850)
   where name = 'Goat Milk & Honey Bar';
  if n <> 0 then raise exception 'sold-out product should not appear in search'; end if;
  select count(*) into n from search_products('goat milk soap', -1.2895, 36.7850)
   where name = 'Whipped Goat Milk & Shea Soap';
  if n <> 1 then raise exception 'in-stock goat milk soap should appear'; end if;
end $$;

-- 4. Typos still find things (trigram similarity).
do $$
begin
  if not exists (select 1 from search_products('lavendar butter', -1.2895, 36.7850)) then
    raise exception 'misspelt "lavendar" should still find Lavender Body Butter';
  end if;
end $$;

-- 5. Unconfirmed stock for 5+ days shows as "ask", never as available.
do $$
declare a availability;
  -- (a null result would pass silently, so check the product is visible first)
begin
  update products set availability_confirmed_at = now() - interval '6 days'
   where name = 'Aloe & Peppermint Scalp Mist';
  select availability into a from public_products where name = 'Aloe & Peppermint Scalp Mist';
  if a is null then raise exception 'test product should be visible'; end if;
  if a <> 'ask' then raise exception 'stale availability should show as ask, got %', a; end if;
  -- Maker confirms again -> available
  update products set availability = 'low' where name = 'Aloe & Peppermint Scalp Mist';
  select availability into a from public_products where name = 'Aloe & Peppermint Scalp Mist';
  if a <> 'low' then raise exception 'reconfirmed availability should show, got %', a; end if;
end $$;

-- 6. Circle cover: Vera is out of Goat Milk & Honey Bar; a partner soap is offered, nearest first.
do $$
declare r record;
begin
  select * into r from circle_cover((select id from products where name = 'Goat Milk & Honey Bar'), -1.2895, 36.7850) limit 1;
  if r.product_id is null then raise exception 'circle cover should offer a partner product'; end if;
  if r.maker_name not in ('Wendy''s Naturals', 'Amani Soapworks') then
    raise exception 'circle cover offered a non-partner: %', r.maker_name;
  end if;
end $$;

-- 7. Circles need both sides: an invited (not yet accepted) maker is never offered.
do $$
declare n int;
begin
  update circle_members set status = 'invited' where maker_id = (select id from makers where slug = 'wendys-naturals');
  update circle_members set status = 'invited' where maker_id = (select id from makers where slug = 'amani-soapworks');
  select count(*) into n from circle_cover((select id from products where name = 'Goat Milk & Honey Bar'), -1.2895, 36.7850);
  if n <> 0 then raise exception 'invited (unaccepted) partners must not cover'; end if;
  update circle_members set status = 'active';
end $$;

-- 8. Unique shop links: same name gets a different slug.
do $$
declare s text;
begin
  s := make_maker_slug('Vera''s Botanicals');
  if s <> 'veras-botanicals-2' then raise exception 'expected veras-botanicals-2, got %', s; end if;
end $$;

-- 9. Payment flow: buyer claims with code, maker decides. Bad codes rejected.
do $$
declare o orders; oid uuid;
begin
  insert into orders (maker_id, total_kes) select id, 800 from makers where slug = 'wendys-naturals' returning id into oid;
  insert into order_items values (oid, (select id from products where name = 'Whipped Goat Milk & Shea Soap'), 1, 600);
  begin
    perform claim_payment(oid, 'bad code!');
    raise exception 'invalid M-Pesa code should be rejected';
  exception when check_violation then null;
  end;
  o := claim_payment(oid, 'tkr4abc123');
  if o.status <> 'payment_claimed' or o.mpesa_code <> 'TKR4ABC123' then raise exception 'claim failed: %', o.status; end if;
  o := maker_decide_payment(oid, false);
  if o.status <> 'payment_not_received' then raise exception 'not received should be recorded'; end if;
  o := claim_payment(oid, 'TKR4ABC124');
  o := maker_decide_payment(oid, true);
  if o.status <> 'confirmed' then raise exception 'received should confirm the order'; end if;
end $$;

-- 10. Reviews only after a confirmed order.
do $$
declare oid uuid;
begin
  insert into orders (maker_id) select id from makers where slug = 'amani-soapworks' returning id into oid;
  insert into order_items values (oid, (select id from products where name = 'Charcoal & Tea Tree Bar'), 1, 450);
  begin
    insert into reviews (order_id, product_id, rating) values (oid, (select id from products where name = 'Charcoal & Tea Tree Bar'), 5);
    raise exception 'review on an unconfirmed order should be blocked';
  exception when raise_exception then
    if sqlerrm not like 'Reviews are only%' then raise; end if;
  end;
end $$;

-- 11. Products go live only after the maker accepts responsibility for their page.
--     Wording is the maker's own: claims are suggested-against in the app, never blocked here.
do $$
declare mid uuid;
begin
  insert into makers (slug, business_name, area_id, approx_lat, approx_lng, status)
  select 'new-maker', 'New Maker', id, lat, lng, 'active' from areas where name = 'Kilimani' returning id into mid;
  begin
    insert into products (maker_id, name, price_kes, is_published) values (mid, 'Hair oil', 500, true);
    raise exception 'publishing before accepting responsibility should be blocked';
  exception when raise_exception then
    if sqlerrm not like 'The maker must accept%' then raise; end if;
  end;
  update makers set terms_accepted_at = now() where id = mid;
  insert into products (maker_id, name, description, price_kes, is_published)
  values (mid, 'Hair oil', 'My grandmother''s remedy for dandruff', 500, true);  -- maker's own words are allowed
end $$;

-- 12. Invoice numbers count up per maker.
do $$
declare mid uuid := (select id from makers where slug = 'kito-organics'); n text;
begin
  n := next_invoice_number(mid);
  if n not like 'INV-____-0001' then raise exception 'first invoice number wrong: %', n; end if;
  insert into invoices (maker_id, number, customer_name) values (mid, n, 'Test');
  n := next_invoice_number(mid);
  if n not like 'INV-____-0002' then raise exception 'second invoice number wrong: %', n; end if;
end $$;

-- 13. "Get it for me" is built but switched off.
do $$
begin
  if (select enabled from feature_flags where key = 'get_it_for_me') then
    raise exception 'get_it_for_me should start switched off';
  end if;
end $$;

-- 14. Makers far away who deliver countrywide still show up, after nearby makers.
do $$
declare r record; n int;
begin
  select count(*) into n from search_products('stretch marks', -1.2895, 36.7850) where maker_name = 'Rift Valley Botanicals';
  if n <> 1 then raise exception 'countrywide maker in Nakuru should appear for a Nairobi buyer'; end if;
  select * into r from search_products('lip balm', -1.2895, 36.7850) limit 1;
  if not r.delivers_countrywide then raise exception 'expected the countrywide flag on the result'; end if;
  -- A far maker who does NOT deliver countrywide stays hidden.
  update makers set delivers_countrywide = false where slug = 'rift-valley-botanicals';
  select count(*) into n from search_products('stretch marks', -1.2895, 36.7850) where maker_name = 'Rift Valley Botanicals';
  if n <> 0 then raise exception 'far maker without countrywide delivery should be hidden'; end if;
  update makers set delivers_countrywide = true where slug = 'rift-valley-botanicals';
end $$;

-- 15. New concerns work (stretch marks, chapped lips) incl. Swahili.
do $$
begin
  if not exists (select 1 from detect_concerns('michirizi tumboni') where slug = 'stretch-marks') then
    raise exception 'michirizi should map to stretch marks';
  end if;
  if not exists (select 1 from detect_concerns('my lips are cracked') where slug = 'chapped-lips') then
    raise exception 'cracked lips should map to chapped lips';
  end if;
end $$;

-- 16. Distance uses the nearest of a maker's area point, pickup points and shops.
do $$
declare d_area double precision; d_near double precision; mid uuid;
begin
  select id into mid from makers where slug = 'mama-wanjiku-naturals';
  -- Buyer in Westlands: Mama Wanjiku's area (Lavington) is further than her Westlands shop.
  select distance_km(-1.2665, 36.8040, approx_lat, approx_lng) into d_area from makers where id = mid;
  d_near := maker_distance_km(mid, -1.2665, 36.8040);
  if d_near >= d_area or d_near > 0.5 then
    raise exception 'nearest location should be the Westlands shop (got % km vs area % km)', d_near, d_area;
  end if;
end $$;

-- 17. Hidden categories stay listed but are not shown to buyers.
do $$
declare n int;
begin
  select count(*) into n from products p join categories c on c.id = p.category_id where c.slug = 'herbal-teas';
  if n = 0 then raise exception 'herbal tea should still be listed'; end if;
  select count(*) into n from public_products pp join categories c on c.id = pp.category_id where c.slug = 'herbal-teas';
  if n <> 0 then raise exception 'herbal tea should not be shown to buyers'; end if;
  select count(*) into n from search_products('hibiscus', -1.2895, 36.7850) where name like 'Hibiscus%';
  if n <> 0 then raise exception 'search should not return hidden categories'; end if;
  update categories set shown = true where slug = 'herbal-teas';
  select count(*) into n from search_products('hibiscus', -1.2895, 36.7850) where name like 'Hibiscus%';
  if n = 0 then raise exception 'switching the category on should show it'; end if;
  update categories set shown = false where slug = 'herbal-teas';
end $$;

-- 18. As an anonymous visitor (a buyer's phone): search works through row-level security,
--     unpublished products stay hidden, and the private Circles helper reveals nothing.
-- (Supabase grants these to anon itself; plain PostgreSQL needs them for the test.)
grant usage on schema public, extensions to anon;
grant select on all tables in schema public to anon;
grant execute on all functions in schema public to anon;
update products set is_published = false where name = 'Charcoal & Tea Tree Bar';
set role anon;
do $$
declare n int;
begin
  select count(*) into n from search_products('dry skin', -1.2895, 36.7850);
  if n = 0 then raise exception 'anon search should find dry-skin products'; end if;
  select count(*) into n from public_products where name = 'Charcoal & Tea Tree Bar';
  if n <> 0 then raise exception 'unpublished product visible to anon via view'; end if;
  select count(*) into n from products where name = 'Charcoal & Tea Tree Bar';
  if n <> 0 then raise exception 'unpublished product visible to anon via table'; end if;
  select count(*) into n from circles;
  if n <> 0 then raise exception 'anon should not see any circles'; end if;
  -- The helper sits in a schema the web API doesn't expose; for a visitor it returns nothing.
  select count(*) into n from private.my_circle_ids();
  if n <> 0 then raise exception 'visitor should belong to no circles'; end if;
end $$;
reset role;
update products set is_published = true where name = 'Charcoal & Tea Tree Bar';

-- 19. Website sync: only the token holder can write; products upsert with concerns;
--     products gone from the site are hidden; an empty read hides nothing.
insert into private.sync_secrets values ('website_sync', encode(sha256(convert_to('test-token', 'UTF8')), 'hex'));
do $$
declare n int; ok boolean := false;
begin
  begin
    perform sync_maker_products('wrong', 'liafro', '[]'::jsonb);
  exception when insufficient_privilege then ok := true;
  end;
  if not ok then raise exception 'wrong token must be refused'; end if;

  -- New products from a website wait for the maker's OK (audit fix 13)...
  perform sync_maker_products('test-token', 'liafro', '[{"externalId":"1","name":"Shea Butter","category":"butters-creams","priceKes":950}]'::jsonb);
  select count(*) into n from catalog_products where id = 'liafro-1';
  if n <> 0 then raise exception 'a new website product must wait for the maker''s OK'; end if;
  select count(*) into n from products where public_id = 'liafro-1' and hidden_reason = 'awaiting_approval';
  if n <> 1 then raise exception 'a new website product should be marked as waiting'; end if;
  delete from products where public_id = 'liafro-1';
  -- ...unless the maker chose to publish them automatically.
  update makers set auto_publish_website = true where slug = 'liafro';

  n := sync_maker_products('test-token', 'liafro', '[
    {"externalId":"1","name":"Shea Butter","category":"butters-creams","priceKes":950,"priceMaxKes":1700,"inStock":true,
     "sizes":["125g","220g"],"concerns":["very-dry-skin","stretch-marks"],"imageUrl":"https://x/1.jpg","url":"https://liafro.com/1"},
    {"externalId":"2","name":"Soy Candle","category":"candles","priceKes":950,"inStock":true,"concerns":[]},
    {"externalId":"3","name":"Lip Balm","category":"lips","priceKes":300,"inStock":false,"concerns":["chapped-lips"]}
  ]'::jsonb);
  if n <> 3 then raise exception 'expected 3 synced, got %', n; end if;
  select count(*) into n from catalog_products where id = 'liafro-1' and 'stretch-marks' = any(concerns) and price_max_kes = 1700;
  if n <> 1 then raise exception 'synced product with concerns should be in the catalogue'; end if;
  select count(*) into n from catalog_products where id = 'liafro-2';
  if n <> 0 then raise exception 'hidden category (candles) must not be in the catalogue'; end if;
  select count(*) into n from catalog_products where id = 'liafro-3' and availability = 'out';
  if n <> 1 then raise exception 'out-of-stock product keeps its status'; end if;

  -- Second sync: product 3 removed from the site, product 1 price changed.
  n := sync_maker_products('test-token', 'liafro', '[
    {"externalId":"1","name":"Shea Butter","category":"butters-creams","priceKes":990,"inStock":true,"concerns":["very-dry-skin"]},
    {"externalId":"2","name":"Soy Candle","category":"candles","priceKes":950,"inStock":true}
  ]'::jsonb);
  select count(*) into n from catalog_products where id = 'liafro-3';
  if n <> 0 then raise exception 'product removed from the site should be hidden'; end if;
  select count(*) into n from catalog_products where id = 'liafro-1' and price_kes = 990 and concerns = '{very-dry-skin}';
  if n <> 1 then raise exception 'update should change price and concerns'; end if;

  -- Empty read (site down) hides nothing.
  perform sync_maker_products('test-token', 'liafro', '[]'::jsonb);
  select count(*) into n from catalog_products where id = 'liafro-1';
  if n <> 1 then raise exception 'empty sync must not hide products'; end if;

  select count(*) into n from makers where slug = 'liafro' and last_synced_at is not null;
  if n <> 1 then raise exception 'last_synced_at should be set'; end if;

  -- Audit fix 13: whose "helps with" it is, a maker's choices survive the sync, and a product
  -- the maker hid stays hidden; a product back on the website comes back.
  select count(*) into n from catalog_products where id = 'liafro-1' and concerns_from_maker = false;
  if n <> 1 then raise exception 'Asili-guessed concerns should be marked as not the maker''s'; end if;
  update products set concerns_by_maker = true where public_id = 'liafro-1';
  delete from product_concerns where product_id = (select id from products where public_id = 'liafro-1');
  update products set is_published = false, hidden_reason = 'maker_hidden' where public_id = 'liafro-2';
  perform sync_maker_products('test-token', 'liafro', '[
    {"externalId":"1","name":"Shea Butter","category":"butters-creams","priceKes":990,"concerns":["very-dry-skin"]},
    {"externalId":"2","name":"Soy Candle","category":"candles","priceKes":950},
    {"externalId":"3","name":"Lip Balm","category":"lips","priceKes":300}
  ]'::jsonb);
  select count(*) into n from catalog_products where id = 'liafro-1' and concerns = '{}' and concerns_from_maker;
  if n <> 1 then raise exception 'the sync must not change a maker''s own "helps with"'; end if;
  select count(*) into n from products where public_id = 'liafro-2' and not is_published and hidden_reason = 'maker_hidden';
  if n <> 1 then raise exception 'a product the maker hid must stay hidden'; end if;
  select count(*) into n from catalog_products where id = 'liafro-3';
  if n <> 1 then raise exception 'a product back on the website should come back'; end if;
end $$;

-- Visitors can read the catalogue but never the token fingerprints.
grant select on all tables in schema public to anon;
set role anon;
do $$
declare n int;
begin
  select count(*) into n from catalog_products where id = 'tummy-butter';
  if n <> 1 then raise exception 'visitor should see sample products by their stable id'; end if;
  begin
    select count(*) into n from private.sync_secrets;
    raise exception 'visitor must not read sync secrets';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

-- 20. Maker accounts: one shop each, protected fields set by the database, own data only.
grant usage on schema public, extensions to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
insert into auth.users (id, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', '{"phone":"254712345678"}'),
  ('22222222-2222-2222-2222-222222222222', '{"phone":"254798765432"}');
do $$
begin
  if not exists (select 1 from profiles where id = '11111111-1111-1111-1111-111111111111' and phone_unverified = '254712345678') then
    raise exception 'a profile should be created for each new account';
  end if;
  if exists (select 1 from makers where slug in ('veras-botanicals') and data_origin <> 'sample') then
    raise exception 'demo makers should be labelled sample';
  end if;
  if exists (select 1 from makers where slug = 'liafro' and data_origin <> 'test') then
    raise exception 'synced makers should be labelled test';
  end if;
end $$;

set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
do $$
declare m makers; n int; ok boolean := false; pid text;
begin
  insert into makers (business_name, area_id, approx_lat, approx_lng, whatsapp, terms_accepted_at,
                      status, verified_at, data_origin, test_listing, plan, slug, owner_id)
  values ('Test Soap Co', (select id from areas where name = 'Kilimani'), 0, 0, '254712345678', now(),
          'suspended', now(), 'live', false, 'pro', 'hacked-slug', '22222222-2222-2222-2222-222222222222')
  returning * into m;
  if m.status <> 'active' or m.verified_at is not null or m.data_origin <> 'test' or not m.test_listing
     or m.plan <> 'listing' or m.slug <> 'test-soap-co' or m.owner_id <> '11111111-1111-1111-1111-111111111111' then
    raise exception 'protected fields must be set by the database (got %)', row_to_json(m);
  end if;
  if abs(m.approx_lat - (-1.2895)) > 0.01 then raise exception 'approximate point should be near the area centre'; end if;

  begin
    insert into makers (business_name, area_id, approx_lat, approx_lng, terms_accepted_at)
    values ('Second Shop', (select id from areas where name = 'Kilimani'), 0, 0, now());
  exception when unique_violation then ok := true;
  end;
  if not ok then raise exception 'one shop per maker'; end if;

  insert into products (maker_id, category_id, name, price_kes, availability, is_published, public_id, source)
  values (m.id, (select id from categories where slug = 'soaps'), 'Oat Soap', 400, 'available', true, 'hack', 'website')
  returning public_id into pid;
  if pid not like 'test-soap-co-%' then raise exception 'product link id should be set by the database, got %', pid; end if;
  select count(*) into n from catalog_products where id = pid;
  if n <> 1 then raise exception 'new maker product should be visible to buyers'; end if;
  select count(*) into n from catalog_makers where slug = 'test-soap-co' and data_origin = 'test' and test_listing;
  if n <> 1 then raise exception 'new maker should appear, labelled test'; end if;

  update makers set status = 'suspended', verified_at = now(), tagline = 'Gentle oat soaps' where id = m.id;
  select * into m from makers where id = m.id;
  if m.status <> 'active' or m.verified_at is not null or m.tagline <> 'Gentle oat soaps' then
    raise exception 'maker may edit their tagline but not protected fields';
  end if;

  update makers set tagline = 'hacked' where slug = 'veras-botanicals';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'must not edit another maker'; end if;
  delete from makers where slug = 'veras-botanicals';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'must not delete another maker'; end if;
end $$;

-- A second account cannot touch the first maker's products.
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$
declare n int;
begin
  update products set price_kes = 1 where name = 'Oat Soap';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'another account must not edit my products'; end if;
end $$;

-- The owner can delete their test shop ("Start over"); products go with it.
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
do $$
declare n int;
begin
  delete from makers where slug = 'test-soap-co';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'owner should be able to delete their test shop'; end if;
end $$;
reset role;
select set_config('request.jwt.claim.sub', '', false);
do $$ begin
  if exists (select 1 from products where name = 'Oat Soap') then raise exception 'products should go with the shop'; end if;
end $$;

-- 21. Real phone login: a verified phone takes over the test shop made under that number with the
--     old anonymous login; the "send code" step refuses non-test numbers and only Auth may run it.
do $$
declare anon_id uuid := gen_random_uuid(); real_id uuid := gen_random_uuid(); m makers; r jsonb; n int;
begin
  insert into auth.users (id, is_anonymous, raw_user_meta_data) values (anon_id, true, '{"phone":"+254700000777"}');
  insert into makers (business_name, slug, area_id, approx_lat, approx_lng, terms_accepted_at, owner_id, data_origin)
  values ('Claim Me Soaps', 'claim-me-soaps', (select id from areas where name = 'Kilimani'), -1.29, 36.78, now(), anon_id, 'test');

  insert into auth.users (id, phone) values (real_id, '254700000777');
  select * into m from makers where slug = 'claim-me-soaps';
  if m.owner_id <> anon_id then raise exception 'an unconfirmed phone must not take over the test shop'; end if;

  update auth.users set phone_confirmed_at = now() where id = real_id;
  select * into m from makers where slug = 'claim-me-soaps';
  if m.owner_id <> real_id then raise exception 'confirmed phone should take over the test shop'; end if;
  select count(*) into n from profiles where id = real_id and phone = '+254700000777';
  if n <> 1 then raise exception 'confirmed phone should be recorded on the profile'; end if;

  r := public.asili_send_code('{"user":{},"sms":{"otp":"123456"}}');
  if (r->'error'->>'http_code')::int <> 403 then raise exception 'send-code step should refuse for now'; end if;
  -- (Tests above grant every public function to visitors, so the migration's revoke from visitors
  --  is checked on the real project instead; here we check Auth can run it.)
  if not has_function_privilege('supabase_auth_admin', 'public.asili_send_code(jsonb)', 'execute') then
    raise exception 'Auth must be able to run the send-code step';
  end if;
  delete from makers where slug = 'claim-me-soaps';
end $$;

-- 22. A price for each size, read from the maker's website; junk entries are dropped.
do $$
declare sp jsonb;
begin
  perform sync_maker_products('test-token', 'liafro', '[
    {"externalId":"1","name":"Shea Butter","category":"butters-creams","priceKes":990,"priceMaxKes":1800,"inStock":true,
     "sizes":["15ml","30ml"],
     "sizePrices":[{"label":"15ml","priceKes":1000,"inStock":true},{"label":"30ml","priceKes":1800,"inStock":false},
                   {"label":"","priceKes":5},{"label":"bad","priceKes":"free"},"junk"]}
  ]'::jsonb);
  select size_prices into sp from catalog_products where id = 'liafro-1';
  if sp <> '[{"label":"15ml","price_kes":1000,"in_stock":true},{"label":"30ml","price_kes":1800,"in_stock":false}]'::jsonb then
    raise exception 'size prices should be kept in order and cleaned, got %', sp;
  end if;
  -- A later sync without size prices clears them.
  perform sync_maker_products('test-token', 'liafro', '[{"externalId":"1","name":"Shea Butter","category":"butters-creams","priceKes":990}]'::jsonb);
  select size_prices into sp from catalog_products where id = 'liafro-1';
  if sp <> '[]'::jsonb then raise exception 'size prices should clear when the site drops them'; end if;
end $$;

-- 23. "Delete my account and data": a maker removes their shop, products and login; others untouched.
do $$
declare me uuid := gen_random_uuid(); other uuid := gen_random_uuid(); n int;
begin
  insert into auth.users (id, phone, phone_confirmed_at) values (me, '254700000888', now()), (other, '254700000889', now());
  insert into makers (business_name, slug, area_id, approx_lat, approx_lng, terms_accepted_at, owner_id, data_origin)
  values ('Delete Me Soaps', 'delete-me-soaps', (select id from areas where name = 'Kilimani'), -1.29, 36.78, now(), me, 'test'),
         ('Keep Me Soaps', 'keep-me-soaps', (select id from areas where name = 'Kilimani'), -1.29, 36.78, now(), other, 'test');
  insert into products (maker_id, name, price_kes) select id, 'Bar', 300 from makers where slug = 'delete-me-soaps';

  perform set_config('request.jwt.claim.sub', me::text, true);
  set local role authenticated;
  perform public.delete_my_account();
  reset role;

  select count(*) into n from makers where slug = 'delete-me-soaps';
  if n <> 0 then raise exception 'shop should be deleted'; end if;
  select count(*) into n from auth.users where id = me;
  if n <> 0 then raise exception 'login should be deleted'; end if;
  select count(*) into n from profiles where id = me;
  if n <> 0 then raise exception 'profile should be deleted'; end if;
  select count(*) into n from makers where slug = 'keep-me-soaps';
  if n <> 1 then raise exception 'other makers must be untouched'; end if;
  -- (visitor access is checked on the real project: tests above grant every function to visitors)
  delete from makers where slug = 'keep-me-soaps';
  delete from auth.users where id = other;
end $$;

-- 24. Audit fixes: users can't change their profile's phone or role, can't delete their profile,
--     and can't create orders (fake orders would block a maker's "Delete my account").
do $$
declare me uuid := gen_random_uuid(); victim uuid := gen_random_uuid(); n int; ok boolean;
begin
  insert into auth.users (id, phone, phone_confirmed_at) values (me, '254700000901', now());
  insert into auth.users (id, phone, phone_confirmed_at) values (victim, '254700000902', now());
  insert into makers (business_name, slug, area_id, approx_lat, approx_lng, terms_accepted_at, owner_id, data_origin, status)
  values ('Victim Soaps', 'victim-soaps', (select id from areas where name = 'Kilimani'), -1.29, 36.78, now(), victim, 'test', 'active');

  perform set_config('request.jwt.claim.sub', me::text, true);
  set local role authenticated;
  select count(*) into n from profiles where id = me;
  if n <> 1 then raise exception 'a user should still see their own profile'; end if;
  update profiles set role = 'admin', phone = '+254711000000' where id = me;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'a user must not change their profile phone or role'; end if;
  delete from profiles where id = me;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'a user must not delete their profile'; end if;
  ok := false;
  begin
    insert into orders (buyer_id, maker_id, status, total_kes)
    values (me, (select id from makers where slug = 'victim-soaps'), 'confirmed', 1);
  exception when insufficient_privilege then ok := true;
  end;
  if not ok then raise exception 'a user must not create orders directly'; end if;
  reset role;

  select count(*) into n from profiles where id = me and role = 'maker' and phone = '+254700000901';
  if n <> 1 then raise exception 'profile should be unchanged'; end if;
  delete from makers where slug = 'victim-soaps';
  delete from auth.users where id in (me, victim);
end $$;

-- 25. Audit fixes 14 and 20: sample makers aren't "Verified"; a suspended maker's products can't be
--     read by visitors even from the base table; stock checks can't be dated in the future.
do $$
declare n int; me uuid := gen_random_uuid(); ts timestamptz; vid uuid;
begin
  select id into vid from makers where slug = 'veras-botanicals';
  select count(*) into n from products where maker_id = vid and is_published;
  if n = 0 then raise exception 'test needs a sample maker with products'; end if;
  select count(*) into n from catalog_makers where data_origin = 'sample' and verified;
  if n <> 0 then raise exception 'sample makers must not show as Verified'; end if;

  update makers set status = 'suspended' where slug = 'veras-botanicals';
  set local role anon;
  select count(*) into n from products where maker_id = vid;
  reset role;
  if n <> 0 then raise exception 'visitors must not read a suspended maker''s products'; end if;
  update makers set status = 'active' where slug = 'veras-botanicals';

  insert into auth.users (id, phone, phone_confirmed_at) values (me, '254700000903', now());
  insert into makers (business_name, slug, area_id, approx_lat, approx_lng, terms_accepted_at, owner_id, data_origin)
  values ('Future Soaps', 'future-soaps', (select id from areas where name = 'Kilimani'), -1.29, 36.78, now(), me, 'test');
  perform set_config('request.jwt.claim.sub', me::text, true);
  set local role authenticated;
  insert into products (maker_id, name, price_kes, availability_confirmed_at)
    select id, 'Bar', 300, '2099-01-01' from makers where slug = 'future-soaps';
  reset role;
  select availability_confirmed_at into ts from products where name = 'Bar' and maker_id = (select id from makers where slug = 'future-soaps');
  if ts > now() + interval '1 minute' then raise exception 'stock check must not be dated in the future'; end if;
  delete from makers where slug = 'future-soaps';
  delete from auth.users where id = me;
end $$;

-- 26. "Recommend a maker" (audit fix 18): visitors can send one (small), never read them.
grant insert on recommendations to anon; -- Supabase gives visitors this by default
set role anon;
do $$
declare n int; ok boolean := false;
begin
  insert into recommendations (maker_name, where_found, handle_or_link, makes) values ('Kanga Soaps', 'instagram', '@kangasoaps', '{Soaps}');
  begin
    insert into recommendations (maker_name) values (repeat('x', 500));
  exception when check_violation then ok := true;
  end;
  if not ok then raise exception 'oversized recommendation must be refused'; end if;
end $$;
reset role;
do $$
declare n int;
begin
  select count(*) into n from recommendations where maker_name = 'Kanga Soaps' and not credit_me;
  if n <> 1 then raise exception 'recommendation should be saved'; end if;
end $$;

\echo 'All database tests passed.'
