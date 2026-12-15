-- Admin dashboard steps 6–7: reports (docs/admin-dashboard-plan.md).
-- Counts things, never people. Words and concerns searched fewer than 5 times in the period are
-- never shown (admin_top_searches already does this for words). Daily totals carry no words.

-- Searches per day: how many, and how many found nothing.
create or replace function public.admin_search_totals(p_days int default 30)
returns table (day date, searches bigint, found_nothing bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  perform private.require_admin();
  return query
    select d.day,
           coalesce(sum(n) filter (where kind = 'search'), 0)::bigint,
           coalesce(sum(n) filter (where kind = 'search_empty'), 0)::bigint
      from daily_counts d
     where kind in ('search', 'search_empty')
       and d.day > (now() at time zone 'Africa/Nairobi')::date - greatest(1, least(p_days, 366))
     group by d.day order by d.day;
end $$;

-- Concerns buyers searched for: a search counts towards a concern when it is the concern's name
-- or one of the words buyers use for it, or contains one. Concerns under 5 searches are hidden.
create or replace function public.admin_concern_searches(p_days int default 30)
returns table (concern text, searches bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  perform private.require_admin();
  return query
    select c.name, sum(d.n)::bigint
      from concerns c
      join daily_counts d
        on d.kind = 'search'
       and d.day > (now() at time zone 'Africa/Nairobi')::date - greatest(1, least(p_days, 366))
       and exists (select 1 from unnest(array_append(c.synonyms, lower(c.name))) w
                    where length(w) >= 3 and (d.key = w or d.key like '%' || w || '%'))
     group by c.name having sum(d.n) >= 5 order by 2 desc, 1;
end $$;

revoke execute on function public.admin_search_totals(int), public.admin_concern_searches(int) from public, anon;
grant execute on function public.admin_search_totals(int), public.admin_concern_searches(int) to authenticated;
