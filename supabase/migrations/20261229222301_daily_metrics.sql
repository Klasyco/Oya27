create table if not exists public.metrics (
  id uuid primary key default gen_random_uuid(),
  day date not null,
  event_type text not null,
  route text not null,
  count integer not null default 1,
  created_at timestamptz not null default now()
);

alter table public.metrics enable row level security;
revoke all on public.metrics from public, anon, authenticated;
grant select, insert, update on public.metrics to service_role;

alter table public.metrics
  add column if not exists source text not null default '',
  drop constraint if exists metrics_day_event_type_route_key;

create unique index if not exists metrics_daily_key
  on public.metrics (day, event_type, route, source);

create or replace function public.increment_metric(p_type text, p_route text, p_source text default '')
returns void language sql security invoker set search_path = '' as $$
  insert into public.metrics (day, event_type, route, source, count)
  values ((now() at time zone 'Africa/Lagos')::date, p_type, p_route, p_source, 1)
  on conflict (day, event_type, route, source)
  do update set count = public.metrics.count + 1;
$$;
revoke execute on function public.increment_metric(text,text,text) from public, anon, authenticated;
grant execute on function public.increment_metric(text,text,text) to service_role;
