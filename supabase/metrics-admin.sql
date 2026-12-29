-- Run in the Supabase SQL Editor. Days follow West Africa Time (UTC+1).
-- Daily activity for the last 30 days
select day, event_type, sum(count) as events
from public.metrics
where day >= (now() at time zone 'Africa/Lagos')::date - 29
group by day, event_type
order by day desc, event_type;

-- Daily page views by route
select day, route, count as views
from public.metrics
where event_type = 'page_view'
order by day desc, views desc;

-- Wish generation sources
select day, coalesce(nullif(source, ''), 'unknown') as source, count
from public.metrics
where event_type = 'wish_generated'
order by day desc, count desc;
