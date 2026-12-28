begin;

-- Extend only existing single-column allowlists with the original values.
-- Leave unrelated checks and any custom categories already in use alone.
do $$
declare
  c record;
  labels text[];
begin
  for c in
    select conrelid::regclass as tab, conname, pg_get_expr(conbin, conrelid) as expr
    from pg_constraint
    join pg_attribute on attrelid = conrelid and conkey = array[attnum]
    where contype = 'c'
      and ((conrelid = 'public.spots'::regclass and attname = 'type')
        or (conrelid = 'public.posts'::regclass and attname = 'category'))
  loop
    if c.expr not like '% = ANY (ARRAY[%])%' then continue; end if;
    select array_agg(m[1] order by m[1]) into labels
      from regexp_matches(c.expr, '''([^'']+)''', 'g') m;
    if c.tab = 'public.spots'::regclass and labels = array['church','club','fireworks','other'] then
      execute format('alter table public.spots drop constraint %I', c.conname);
      alter table public.spots add constraint spots_type_check
        check (type in ('church','club','fireworks','party','concert','beach','rooftop','vigil','house-party','other'));
    elsif c.tab = 'public.posts'::regclass and labels = array['confess','drop','forgive'] then
      execute format('alter table public.posts drop constraint %I', c.conname);
      alter table public.posts add constraint posts_category_check
        check (category in ('confess','forgive','drop','grateful','manifest','lesson','prayer','funny','advice'));
    end if;
  end loop;
end;
$$;

create or replace function public.submit_crossover_spot(submission jsonb)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  s public.spots%rowtype;
begin
  if jsonb_typeof(submission->'name') is distinct from 'string'
    or btrim(submission->>'name') = ''
    or coalesce(submission->>'type', '') not in ('church', 'club', 'fireworks', 'party', 'concert', 'beach', 'rooftop', 'vigil', 'house-party', 'other')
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

revoke all on function public.submit_crossover_spot(jsonb) from public;
grant execute on function public.submit_crossover_spot(jsonb) to anon;

commit;
