-- Requires public.spots with a generated id and a created_at default.
-- Keep writes behind narrow functions so anon never needs UPDATE or access to pending rows.
begin;

alter table public.spots enable row level security;
grant select (id, name, type, area, lat, lng, start_time, rsvp_count, approved, created_at)
  on public.spots to anon;
create policy crossover_read_approved on public.spots for select to anon
  using (approved is true);
-- Restrict any pre-existing broader SELECT policies for anonymous callers.
create policy crossover_hide_pending on public.spots as restrictive for select to anon
  using (approved is true);

create or replace function public.submit_crossover_spot(submission jsonb)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  s public.spots%rowtype;
begin
  if jsonb_typeof(submission->'name') is distinct from 'string'
    or btrim(submission->>'name') = ''
    or coalesce(submission->>'type', '') not in ('church', 'club', 'fireworks', 'other')
    or jsonb_typeof(submission->'lat') is distinct from 'number'
    or jsonb_typeof(submission->'lng') is distinct from 'number' then
    raise exception 'Invalid spot' using errcode = '23514';
  end if;

  -- Cast coordinates and time to the existing table's types. Never trust client approval or counts.
  s := jsonb_populate_record(null::public.spots, submission);
  if s.lat not between -90 and 90 or s.lng not between -180 and 180 then
    raise exception 'Invalid coordinates' using errcode = '23514';
  end if;

  insert into public.spots (name, type, area, lat, lng, start_time, approved, rsvp_count)
  values (btrim(s.name), s.type, s.area, s.lat, s.lng, s.start_time, false, 0)
  returning * into s;
  return jsonb_build_object(
    'id', s.id, 'name', s.name, 'type', s.type, 'area', s.area, 'lat', s.lat,
    'lng', s.lng, 'start_time', s.start_time, 'rsvp_count', s.rsvp_count, 'approved', s.approved
  );
end;
$$;

create or replace function public.rsvp_crossover_spot(spot_id text)
returns bigint
language plpgsql security definer set search_path = ''
as $$
declare
  target_id public.spots.id%type := spot_id;
  new_count bigint;
begin
  update public.spots
    set rsvp_count = coalesce(rsvp_count, 0) + 1
    where id = target_id and approved is true
    returning rsvp_count into new_count;
  return new_count;
end;
$$;

revoke all on function public.submit_crossover_spot(jsonb) from public;
revoke all on function public.rsvp_crossover_spot(text) from public;
grant execute on function public.submit_crossover_spot(jsonb) to anon;
grant execute on function public.rsvp_crossover_spot(text) to anon;

commit;
