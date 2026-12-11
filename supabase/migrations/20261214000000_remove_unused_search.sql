-- Architecture review #5: the database had its own copy of the search rules (written before the
-- app's search). The app never called it, and two copies of the same rules drift apart, so it's
-- removed. Search lives in one place: web/lib/search.ts (with its tests).
-- Kept: norm() (used for shop names and indexes), distance helpers (used by Circles and checks).
drop function if exists public.search_products(text, double precision, double precision, double precision, int);
drop function if exists public.words_query(text);
drop function if exists public.detect_concerns(text);
