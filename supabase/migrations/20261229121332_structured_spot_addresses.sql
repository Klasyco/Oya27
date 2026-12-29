alter table public.spots
  add column if not exists address_text text,
  add column if not exists street text,
  add column if not exists city text,
  add column if not exists state text,
  add column if not exists country text,
  add column if not exists postal_code text,
  add column if not exists bus_stop text,
  alter column lat drop not null,
  alter column lng drop not null,
  add constraint spots_location_required check (
    (lat is not null and lng is not null) or
    (lat is null and lng is null and
     nullif(btrim(street), '') is not null and nullif(btrim(city), '') is not null and
     nullif(btrim(state), '') is not null and nullif(btrim(country), '') is not null)
  );

grant select (address_text, street, city, state, country, postal_code, bus_stop) on public.spots to anon;

create or replace function public.submit_crossover_spot(submission jsonb)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  s public.spots%rowtype;
  a jsonb := submission->'address';
  field text;
begin
  if jsonb_typeof(submission->'name') is distinct from 'string'
    or btrim(submission->>'name') = ''
    or coalesce(submission->>'type', '') not in ('church', 'club', 'fireworks', 'party', 'concert', 'beach', 'rooftop', 'vigil', 'house-party', 'other') then
    raise exception 'Invalid spot' using errcode = '23514';
  end if;

  if a is not null and a <> 'null'::jsonb then
    if jsonb_typeof(a) <> 'object' then
      raise exception 'Invalid address' using errcode = '23514';
    end if;
    foreach field in array array['street','city','state','country','postal_code','bus_stop'] loop
      if jsonb_typeof(a->field) not in ('string', 'null')
        or char_length(a->>field) > 160
        or (field in ('street','city','state','country') and coalesce(a->>field, '') !~ '[^[:space:]]') then
        raise exception 'Invalid address field' using errcode = '23514';
      end if;
    end loop;
    s.street := btrim(a->>'street');
    s.city := btrim(a->>'city');
    s.state := btrim(a->>'state');
    s.country := btrim(a->>'country');
    s.postal_code := nullif(btrim(a->>'postal_code'), '');
    s.bus_stop := nullif(btrim(a->>'bus_stop'), '');
    s.address_text := concat_ws(', ', s.street, s.city, s.state, s.postal_code, s.country);
  else
    if jsonb_typeof(submission->'address_text') not in ('string', 'null')
      or length(btrim(submission->>'address_text')) > 160 then
      raise exception 'Invalid address' using errcode = '23514';
    end if;
    s.address_text := nullif(btrim(submission->>'address_text'), '');
  end if;

  if s.street is null or submission->>'lat' is not null or submission->>'lng' is not null then
    if jsonb_typeof(submission->'lat') is distinct from 'number'
      or jsonb_typeof(submission->'lng') is distinct from 'number'
      or (submission->>'lat')::numeric not between -90 and 90
      or (submission->>'lng')::numeric not between -180 and 180 then
      raise exception 'Invalid coordinates' using errcode = '23514';
    end if;
    s.lat := (submission->>'lat')::double precision;
    s.lng := (submission->>'lng')::double precision;
  end if;

  insert into public.spots (name, type, area, lat, lng, start_time, approved, rsvp_count,
    address_text, street, city, state, country, postal_code, bus_stop)
  values (btrim(submission->>'name'), submission->>'type', coalesce(nullif(btrim(submission->>'area'), ''), s.city),
    s.lat, s.lng, submission->>'start_time', false, 0,
    s.address_text, s.street, s.city, s.state, s.country, s.postal_code, s.bus_stop)
  returning * into s;
  return jsonb_build_object(
    'id', s.id, 'name', s.name, 'type', s.type, 'area', s.area, 'address_text', s.address_text,
    'lat', s.lat, 'lng', s.lng, 'start_time', s.start_time, 'rsvp_count', s.rsvp_count, 'approved', s.approved
  );
end;
$$;

revoke all on function public.submit_crossover_spot(jsonb) from public;
grant execute on function public.submit_crossover_spot(jsonb) to anon;
