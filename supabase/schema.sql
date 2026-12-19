-- Run once in a dedicated Supabase Free project's SQL Editor. Safe to rerun.
-- Anonymous users can create a snapshot or fetch one by exact UUID. There is
-- no public list, update or delete operation. Use only synthetic workloads.
begin;
create table if not exists public.cw_scenarios (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  workload jsonb not null check (jsonb_typeof(workload)='object' and octet_length(workload::text) <= 4096),
  created_at timestamptz not null default now()
);
alter table public.cw_scenarios enable row level security;
revoke all on public.cw_scenarios from public, anon, authenticated;

create or replace function public.cw_save(p_name text, p_workload jsonb)
returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare
  item public.cw_scenarios;
  val jsonb;
begin
  if p_workload is null or jsonb_typeof(p_workload) <> 'object'
     or not (p_workload ?& array['users','traffic','storageGB','dataOutGB','osControl','onCampus','community','size'])
     or jsonb_typeof(p_workload->'traffic') <> 'array'
     or jsonb_array_length(p_workload->'traffic') <> 24
     or jsonb_typeof(p_workload->'users') <> 'number'
     or (p_workload->>'users')::numeric not between 1 and 10000000
     or trunc((p_workload->>'users')::numeric) <> (p_workload->>'users')::numeric
     or jsonb_typeof(p_workload->'storageGB') <> 'number'
     or (p_workload->>'storageGB')::numeric not between 0 and 10000000
     or jsonb_typeof(p_workload->'dataOutGB') <> 'number'
     or (p_workload->>'dataOutGB')::numeric not between 0 and 10000000
     or jsonb_typeof(p_workload->'osControl') <> 'boolean'
     or jsonb_typeof(p_workload->'onCampus') <> 'boolean'
     or jsonb_typeof(p_workload->'community') <> 'boolean'
     or jsonb_typeof(p_workload->'size') <> 'string'
     or (p_workload->>'size') not in ('small','medium','large')
     or p_name ~ '[[:cntrl:]]'
  then raise exception 'Invalid scenario'; end if;
  for val in select value from jsonb_array_elements(p_workload->'traffic') loop
    if jsonb_typeof(val) <> 'number' or val::text::numeric not between 0 and 1000000
    then raise exception 'Invalid traffic'; end if;
  end loop;
  insert into public.cw_scenarios(name,workload) values (btrim(p_name),p_workload)
    returning * into item;
  return to_jsonb(item);
end;
$function$;
create or replace function public.cw_get(p_id uuid)
returns jsonb language sql stable security definer set search_path = ''
as $function$
  select to_jsonb(s) from public.cw_scenarios s where id=p_id;
$function$;
revoke execute on function public.cw_get(uuid), public.cw_save(text,jsonb) from public,anon,authenticated;
grant execute on function public.cw_get(uuid), public.cw_save(text,jsonb) to anon,authenticated;
commit;
