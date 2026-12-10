-- Hardening from the Supabase security advisor (10 Dec 2026).
-- 1. The buyer-facing view checks permissions as the person asking (not as its owner),
--    so row-level security applies to everyone who reads it.
-- 2. The Circles helper moves to a private schema that isn't reachable over the web API.
-- 3. The search add-on (pg_trgm) lives in its own "extensions" schema.
-- 4. Every function looks only in known schemas (no search_path tricks).

create schema if not exists extensions;
alter extension pg_trgm set schema extensions;

alter view public_products set (security_invoker = true);

create schema if not exists private;
grant usage on schema private to anon, authenticated;
alter function public.my_circle_ids() set schema private;
alter function private.my_circle_ids() set search_path = public;

alter function public.set_updated_at()                                   set search_path = public, extensions;
alter function public.distance_km(double precision, double precision, double precision, double precision) set search_path = public, extensions;
alter function public.norm(text)                                         set search_path = public, extensions;
alter function public.maker_distance_km(uuid, double precision, double precision) set search_path = public, extensions;
alter function public.make_maker_slug(text)                              set search_path = public, extensions;
alter function public.products_need_maker_terms()                        set search_path = public, extensions;
alter function public.touch_availability()                               set search_path = public, extensions;
alter function public.circle_cover(uuid, double precision, double precision) set search_path = public, extensions;
alter function public.claim_payment(uuid, text)                          set search_path = public, extensions;
alter function public.maker_decide_payment(uuid, boolean)                set search_path = public, extensions;
alter function public.reviews_need_confirmed_order()                     set search_path = public, extensions;
alter function public.next_invoice_number(uuid)                          set search_path = public, extensions;
alter function public.detect_concerns(text)                              set search_path = public, extensions;
alter function public.words_query(text)                                  set search_path = public, extensions;
alter function public.search_products(text, double precision, double precision, double precision, int) set search_path = public, extensions;
