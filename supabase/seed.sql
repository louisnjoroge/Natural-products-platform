-- Sample data for development and demos. All makers, products and prices are made up.

insert into areas (name, city, lat, lng) values
  ('Kilimani',    'Nairobi', -1.2895, 36.7850),
  ('Ngong Road',  'Nairobi', -1.3005, 36.7725),
  ('Lavington',   'Nairobi', -1.2780, 36.7690),
  ('Kileleshwa',  'Nairobi', -1.2810, 36.7830),
  ('Westlands',   'Nairobi', -1.2665, 36.8040),
  ('Gigiri',      'Nairobi', -1.2335, 36.8045),
  ('Karen',       'Nairobi', -1.3190, 36.7090),
  ('Ruaka',       'Kiambu',  -1.2075, 36.7780),
  ('Thika',       'Kiambu',  -1.0333, 37.0693),
  ('Nakuru',      'Nakuru',  -0.3031, 36.0800),
  ('Naivasha',    'Nakuru',  -0.7167, 36.4333),
  ('Nyeri',       'Nyeri',   -0.4201, 36.9476),
  ('Eldoret',     'Uasin Gishu', 0.5143, 35.2698),
  ('Kisumu',      'Kisumu',  -0.0917, 34.7680),
  ('Mombasa',     'Mombasa', -4.0435, 39.6682),
  ('Machakos',    'Machakos', -1.5177, 37.2634),
  ('Nairobi CBD', 'Nairobi',  -1.2864, 36.8235);

insert into categories (slug, name) values
  ('soaps', 'Soaps'),
  ('hair-care', 'Hair care'),
  ('butters-creams', 'Butters & creams'),
  ('herbal-teas', 'Herbal teas'),
  ('oils', 'Oils'),
  ('essential-oils', 'Essential oils'),
  ('face', 'Face care'),
  ('lips', 'Lips'),
  ('beard', 'Beard care'),
  ('bath', 'Bath & body'),
  ('gift-sets', 'Gift sets'),
  ('candles', 'Candles & home scents'),
  ('snacks', 'Snacks'),
  ('accessories', 'Accessories'),
  ('supplements', 'Wellness & supplements');

-- For now buyers see body, face and hair care only; the rest stays listed.
update categories set shown = false
where slug in ('herbal-teas', 'gift-sets', 'candles', 'snacks', 'accessories', 'supplements');

insert into concerns (slug, name, synonyms, see_doctor_note) values
  ('dry-itchy-scalp', 'Dry, itchy scalp', '{itchy scalp,dry scalp,flaky scalp,scalp itch,kichwa kuwasha,mba}', false),
  ('dandruff', 'Dandruff', '{dandruff,flakes,mba}', false),
  ('thinning-edges', 'Thinning edges', '{thinning edges,edges,bald edges,receding hairline,hair loss}', true),
  ('slow-hair-growth', 'Slow hair growth', '{hair growth,grow hair,hair not growing,nywele kukua}', false),
  ('hair-breakage', 'Hair breakage', '{breakage,hair breaking,brittle hair,split ends}', false),
  ('very-dry-skin', 'Very dry skin', '{dry skin,ashy skin,rough skin,ngozi kavu,cracked skin}', false),
  ('dark-spots', 'Dark spots', '{dark spots,dark marks,hyperpigmentation,uneven skin tone}', false),
  ('acne-prone-skin', 'Acne-prone skin', '{acne,pimples,breakouts,chunusi}', true),
  ('eczema-prone-skin', 'Eczema-prone skin', '{eczema,rash,itchy skin}', true),
  ('sensitive-skin', 'Sensitive skin', '{sensitive skin,irritation,reacts easily}', false),
  ('cracked-heels', 'Cracked heels', '{cracked heels,dry feet,miguu kupasuka}', false),
  ('stress-sleep', 'Stress & sleep', '{stress relief,sleep,relaxing,relaxation,can''t sleep,anxiety,usingizi}', false),
  ('stretch-marks', 'Stretch marks', '{stretch marks,stretchmarks,pregnancy belly,tummy butter,michirizi}', false),
  ('chapped-lips', 'Chapped lips', '{chapped lips,dry lips,cracked lips,lips kupasuka}', false),
  ('razor-bumps', 'Razor bumps', '{razor bumps,shaving bumps,ingrown hairs,razor burn,beard itch}', false),
  ('body-odour', 'Body odour', '{body odour,body odor,sweat smell,deodorant,underarm smell}', false);

-- Makers (approximate points near their area centres)
insert into makers (slug, business_name, tagline, area_id, approx_lat, approx_lng, whatsapp, instagram, website_url,
                    brand_color, till_number, status, plan, verified_at, delivers_countrywide, terms_accepted_at)
select v.slug, v.name, v.tagline, a.id, a.lat + v.dlat, a.lng + v.dlng, v.wa, v.ig, v.web, v.color, v.till,
       'active', v.plan::maker_plan, null /* sample makers are never "Verified" */, v.countrywide, now()
from (values
  ('veras-botanicals', 'Vera''s Botanicals', 'Small-batch soaps and butters, made in Kilimani.', 'Kilimani', 0.002, -0.001, '254700000001', 'verasbotanicals', 'https://verasbotanicals.example', '#5B2654', '000001', 'pro', false),
  ('wendys-naturals', 'Wendy''s Naturals', 'Gentle soaps for sensitive skin.', 'Ngong Road', -0.001, 0.002, '254700000002', 'wendysnaturals', null, '#C9772B', '000002', 'listing', false),
  ('amani-soapworks', 'Amani Soapworks', 'Charcoal and clay soaps.', 'Kileleshwa', 0.001, 0.001, '254700000003', 'amanisoapworks', null, '#6B2E63', '000003', 'listing', false),
  ('kito-organics', 'Kito Organics', 'Herbal teas and hair oils.', 'Westlands', -0.002, 0.001, '254700000004', 'kitoorganics', null, '#4F4A1E', '000004', 'pro', false),
  ('mama-wanjiku-naturals', 'Mama Wanjiku Naturals', 'Traditional hair and scalp oils.', 'Lavington', 0.001, -0.002, '254700000005', 'mamawanjikunaturals', null, '#1E5B3F', '000005', 'listing', false),
  ('rift-valley-botanicals', 'Rift Valley Botanicals', 'Whipped butters and balms from Nakuru. Delivers countrywide.', 'Nakuru', 0.002, 0.001, '254700000006', 'riftvalleybotanicals', null, '#8A5A2B', '000006', 'pro', true)
) as v(slug, name, tagline, area, dlat, dlng, wa, ig, web, color, till, plan, countrywide)
join areas a on a.name = v.area;

-- Products
insert into products (maker_id, category_id, name, description, how_to_use, ingredients, free_from, price_kes,
                      availability, is_published)
select m.id, c.id, v.name, v.descr, v.how, v.ingr, v.free::text[], v.price, v.avail::availability, true
from (values
  ('veras-botanicals', 'soaps', 'Goat Milk & Honey Bar', 'Cold-process bar with fresh goat milk and raw honey.', 'Lather and rinse.', 'Goat milk, raw honey, shea butter, coconut oil', '{paraben-free,sulphate-free}', 550, 'out'),
  ('veras-botanicals', 'butters-creams', 'Lavender Body Butter', 'Whipped shea butter with lavender.', 'Apply to damp skin.', 'Shea butter, lavender oil, coconut oil', '{paraben-free}', 900, 'available'),
  ('veras-botanicals', 'hair-care', 'Tea Tree Sulphate-free Shampoo', 'Gentle wash for a flaky scalp.', 'Massage into wet scalp, rinse.', 'Aloe vera, tea tree oil, coconut surfactant', '{sulphate-free,paraben-free}', 1200, 'low'),
  ('wendys-naturals', 'soaps', 'Whipped Goat Milk & Shea Soap', 'Gentle soap for sensitive skin.', 'Lather and rinse.', 'Goat milk, shea butter, olive oil', '{paraben-free,fragrance-free}', 600, 'available'),
  ('amani-soapworks', 'soaps', 'Charcoal & Tea Tree Bar', 'Deep-cleansing bar.', 'Lather and rinse.', 'Activated charcoal, tea tree oil, coconut oil', '{paraben-free}', 450, 'available'),
  ('kito-organics', 'herbal-teas', 'Hibiscus Tea, 100 g', 'Tart, caffeine-free hibiscus.', 'Steep 5 minutes.', 'Dried hibiscus', '{}', 450, 'available'),
  ('kito-organics', 'hair-care', 'Aloe & Peppermint Scalp Mist', 'Cooling spray for itchy scalps.', 'Spray on scalp daily.', 'Aloe vera, peppermint oil, water', '{paraben-free}', 650, 'available'),
  ('mama-wanjiku-naturals', 'oils', 'Rosemary & Clove Scalp Oil', 'A light oil for scalp and edges.', 'Massage a few drops into the scalp 2-3 times a week.', 'Rosemary, clove, peppermint, cold-pressed castor oil', '{}', 850, 'available'),
  ('mama-wanjiku-naturals', 'oils', 'Baobab Body Oil', 'Rich oil for very dry skin.', 'Apply after bathing.', 'Baobab oil, vitamin E', '{fragrance-free}', 950, 'available'),
  ('rift-valley-botanicals', 'butters-creams', 'Whipped Tummy Butter', 'Rich shea and cocoa butter for skin during and after pregnancy.', 'Massage into tummy and hips daily.', 'Shea butter, cocoa butter, coconut oil, vitamin E', '{paraben-free}', 1500, 'available'),
  ('rift-valley-botanicals', 'lips', 'Beeswax Lip Balm', 'Soft balm for dry lips.', 'Apply as needed.', 'Beeswax, shea butter, coconut oil', '{paraben-free}', 350, 'available')
) as v(maker, cat, name, descr, how, ingr, free, price, avail)
join makers m on m.slug = v.maker
join categories c on c.slug = v.cat;

insert into product_concerns (product_id, concern_id)
select p.id, c.id
from (values
  ('Tea Tree Sulphate-free Shampoo', 'dry-itchy-scalp'),
  ('Tea Tree Sulphate-free Shampoo', 'dandruff'),
  ('Aloe & Peppermint Scalp Mist', 'dry-itchy-scalp'),
  ('Rosemary & Clove Scalp Oil', 'dry-itchy-scalp'),
  ('Rosemary & Clove Scalp Oil', 'thinning-edges'),
  ('Rosemary & Clove Scalp Oil', 'slow-hair-growth'),
  ('Lavender Body Butter', 'very-dry-skin'),
  ('Baobab Body Oil', 'very-dry-skin'),
  ('Whipped Goat Milk & Shea Soap', 'sensitive-skin'),
  ('Goat Milk & Honey Bar', 'very-dry-skin'),
  ('Hibiscus Tea, 100 g', 'stress-sleep'),
  ('Whipped Tummy Butter', 'stretch-marks'),
  ('Beeswax Lip Balm', 'chapped-lips')
) as v(product, concern)
join products p on p.name = v.product
join concerns c on c.slug = v.concern;

-- Vera, Wendy and Amani are in one Circle, all active.
with c as (
  insert into circles (name, created_by) select 'Nairobi soap circle', id from makers where slug = 'veras-botanicals'
  returning id
)
insert into circle_members (circle_id, maker_id, status, responded_at)
select c.id, m.id, 'active', now() from c, makers m
where m.slug in ('veras-botanicals', 'wendys-naturals', 'amani-soapworks');

-- Pickup points and shops (public places, exact location)
insert into maker_locations (maker_id, kind, name, address, area_id, lat, lng, hours)
select m.id, v.kind::location_kind, v.name, v.address, a.id, v.lat, v.lng, v.hours
from (values
  ('veras-botanicals', 'pickup', 'Kilimani pickup point', 'Argwings Kodhek Road, near the roundabout', 'Kilimani', -1.2921, 36.7861, 'Mon–Sat 10am–6pm'),
  ('mama-wanjiku-naturals', 'shop', 'Mama Wanjiku shop', 'Westlands, Ring Road (ground floor)', 'Westlands', -1.2660, 36.8031, 'Mon–Sun 9am–7pm')
) as v(maker, kind, name, address, area, lat, lng, hours)
join makers m on m.slug = v.maker
join areas a on a.name = v.area;

-- Stable ids for the sample products (used in links: /p/<id>)
update products p set public_id = v.pid
from (values
  ('Goat Milk & Honey Bar', 'goat-milk-honey-bar'), ('Lavender Body Butter', 'lavender-body-butter'),
  ('Tea Tree Sulphate-free Shampoo', 'tea-tree-shampoo'), ('Whipped Goat Milk & Shea Soap', 'goat-milk-shea-soap'),
  ('Charcoal & Tea Tree Bar', 'charcoal-tea-tree-bar'), ('Hibiscus Tea, 100 g', 'hibiscus-tea'),
  ('Aloe & Peppermint Scalp Mist', 'aloe-peppermint-mist'), ('Rosemary & Clove Scalp Oil', 'rosemary-clove-oil'),
  ('Whipped Tummy Butter', 'tummy-butter'), ('Beeswax Lip Balm', 'beeswax-lip-balm'), ('Baobab Body Oil', 'baobab-body-oil')
) as v(name, pid)
where p.name = v.name;
update products set price_max_kes = 2800, sizes = '{212ml,330ml}' where public_id = 'tummy-butter';

-- Makers synced from their own websites (listed for testing with their OK).
insert into makers (slug, business_name, tagline, area_id, approx_lat, approx_lng, whatsapp, instagram, website_url,
                    brand_color, status, plan, delivers_countrywide, terms_accepted_at, synced_from, test_listing)
select v.slug, v.name, v.tagline, a.id, v.lat, v.lng, v.wa, v.ig, v.web, v.color, 'active', 'listing', true, now(), v.site, true
from (values
  ('mugzies-naturals', 'Mugzie''s Naturals', 'Rooted in ancestral wisdom, made for you.', 'Nakuru', -0.3, 36.075, '254722283289', 'mugziesnaturals', 'https://mugziesnaturals.co.ke', '#7A4E2D', 'mugziesnaturals.co.ke'),
  ('liafro', 'Liafro', 'Handcrafted in small batches in Nairobi.', 'Kilimani', -1.2925, 36.7875, '254727412877', 'liafroproducts', 'https://liafro.com', '#A4652A', 'liafro.com'),
  -- Nairobi (no neighbourhood published yet, so the city centre); delivers across Kenya (shipping policy)
  ('bahari-coconut', 'Bahari Coconut', 'Cold-pressed coconut oil, shea butter, soaps and baby care.', 'Nairobi CBD', -1.2864, 36.8235, '254733265139', 'baharicoconut', 'https://baharicoconut.co.ke', null, 'baharicoconut.co.ke'),
  ('double-c-products', 'Double C Products', 'Trusted skin & hair care products.', 'Nairobi CBD', -1.2838, 36.8275, '254743379362', 'double_c_products', 'https://doublecproducts.co.ke', null, 'doublecproducts.co.ke'),
  ('julez-naturals', 'Julez Naturals', 'Organic solutions for radiant hair & skin.', 'Nairobi CBD', -1.2840, 36.8250, '254716628279', null, 'https://www.juleznaturals.co.ke', null, 'juleznaturals.co.ke'),
  -- town not published; delivers countrywide (their site)
  ('organic-cravings', 'Organic Cravings', 'Natural oils, herbs & wellness products.', 'Nairobi CBD', -1.2864, 36.8235, '254726216436', 'organiccravingske', 'https://organiccravings.net', null, 'organiccravings.net'),
  -- town not published yet
  ('mahogany-organics', 'Mahogany Organics', 'Chebe and natural hair care.', 'Nairobi CBD', -1.2864, 36.8235, '254757689302', null, 'https://mahoganyorganicsafrica.com', null, 'mahoganyorganicsafrica.com')
) as v(slug, name, tagline, area, lat, lng, wa, ig, web, color, site)
join areas a on a.name = v.area;

insert into maker_locations (maker_id, kind, name, address, area_id, lat, lng, hours)
select m.id, 'shop', v.name, v.address, a.id, v.lat, v.lng, null
from (values
  ('Liafro pop-up · Village Market', 'Village Market, Ground Floor, Old Wing', 'Gigiri', -1.2297, 36.8045),
  ('Liafro pop-up · Yaya Centre', 'Yaya Centre, 2nd Floor', 'Kilimani', -1.2925, 36.7875)
) as v(name, address, area, lat, lng)
join makers m on m.slug = 'liafro'
join areas a on a.name = v.area;

insert into maker_locations (maker_id, kind, name, address, area_id, lat, lng, hours)
select m.id, 'shop', v.name, v.address, a.id, v.lat, v.lng, v.hours
from (values
  ('double-c-products', 'Double C Products · Starmall', 'Starmall, Shop B11, 2nd Floor, Tom Mboya Street', -1.2838, 36.8275, null),
  ('julez-naturals', 'Julez Naturals · Mithoo Biashara Centre', 'Mithoo Biashara Centre, 1st Floor, Shop F48, Moi Avenue', -1.2840, 36.8250, 'Mon–Sat 8am–7pm')
) as v(slug, name, address, lat, lng, hours)
join makers m on m.slug = v.slug
join areas a on a.name = 'Nairobi CBD';

-- Double C and Julez have shops in the CBD; they don't say they deliver countrywide.
update makers set delivers_countrywide = false where slug in ('double-c-products', 'julez-naturals', 'mahogany-organics');

-- Labels: the made-up demo makers are "sample"; Mugzie's and Liafro are "test" (real, testing with us).
update makers set data_origin = 'sample' where synced_from is null and owner_id is null;
update makers set data_origin = 'test' where synced_from is not null;
-- Bahari Coconut was added for testing with nobody to tap "Show on Asili", so its website products
-- publish automatically (the maker can switch this off once they claim the shop).
update makers set auto_publish_website = true where slug in ('bahari-coconut', 'double-c-products', 'julez-naturals', 'organic-cravings', 'mahogany-organics');
