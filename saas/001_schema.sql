-- Apply once to a new Supabase test project as database owner.
begin;
create table public.ap_companies (
 id uuid primary key default gen_random_uuid(), name text not null check(length(trim(name))>0)
);
create table public.ap_members (
 company_id uuid references public.ap_companies(id) on delete cascade,
 user_id uuid references auth.users(id) on delete cascade,
 role text not null check(role in ('owner','editor','viewer')),
 primary key(company_id,user_id)
);
alter table public.ap_members enable row level security;
alter table public.ap_companies enable row level security;
revoke all on public.ap_members,public.ap_companies from public, anon, authenticated;
grant select on public.ap_members,public.ap_companies to authenticated;
create policy own_membership on public.ap_members for select to authenticated
 using(user_id=(select auth.uid()));
create policy joined_companies on public.ap_companies for select to authenticated
 using(id in (select company_id from public.ap_members where user_id=(select auth.uid())));

-- Each offer is one atomic snapshot. No cross-company object references.
create table public.ap_records (
 company_id uuid not null references public.ap_companies(id),
 kind text not null check(kind in ('project','customer','pricebook','settings')),
 local_id text not null check(length(trim(local_id)) between 1 and 200),
 revision integer not null default 1 check(revision>0),
 data jsonb not null check(jsonb_typeof(data)='object' and octet_length(data::text)<=5000000),
 primary key(company_id,kind,local_id),
 check(kind<>'project' or (
   data ?& array['id','rooms','items','customer'] and data->'id'=to_jsonb(local_id)
   and jsonb_typeof(data->'rooms')='array' and jsonb_typeof(data->'items')='array'
   and jsonb_typeof(data->'customer')='object'))
);
alter table public.ap_records enable row level security;
revoke all on public.ap_records from public,anon,authenticated;
grant select,insert on public.ap_records to authenticated;
create policy read_records on public.ap_records for select to authenticated
 using(company_id in (select company_id from public.ap_members where user_id=(select auth.uid())));
create policy add_records on public.ap_records for insert to authenticated
 with check(revision=1 and exists(select 1 from public.ap_members m
 where m.company_id=ap_records.company_id and m.user_id=(select auth.uid())
 and (m.role='owner' or (m.role='editor' and kind in ('project','customer')))));

-- No direct UPDATE or DELETE grants. Compare and swap under a membership lock.
create function public.ap_save(tenant uuid, category text, record_id text, expected integer, payload jsonb)
returns integer language plpgsql security definer set search_path='' as $$
declare next_revision integer;
begin
 perform 1 from public.ap_members m where m.company_id=tenant and m.user_id=auth.uid()
 and (m.role='owner' or (m.role='editor' and category in ('project','customer'))) for share;
 if not found then raise insufficient_privilege; end if;
 update public.ap_records set revision=revision+1,data=payload
 where company_id=tenant and kind=category and local_id=record_id and revision=expected
 returning revision into next_revision;
 if not found then raise exception 'revision_conflict'; end if;
 return next_revision;
end $$;
revoke all on function public.ap_save(uuid,text,text,integer,jsonb) from public,anon;
grant execute on function public.ap_save(uuid,text,text,integer,jsonb) to authenticated;

create view public.ap_rooms with(security_invoker=true) as
 select company_id,local_id as project_id,revision,r.ordinality as room_number,r.value as room
 from public.ap_records cross join lateral jsonb_array_elements(data->'rooms') with ordinality r
 where kind='project';
create view public.ap_measurements with(security_invoker=true) as
 select company_id,project_id,room_number,revision,room->>'length' as length_m,
 room->>'width' as width_m,room->>'height' as height_m,room->>'wall' as wall_m2,
 room->>'ceiling' as ceiling_m2, room->'cuts' as deductions from public.ap_rooms;
create view public.ap_items with(security_invoker=true) as
 select company_id,local_id as project_id,revision,i.ordinality as item_number,i.value as item
 from public.ap_records cross join lateral jsonb_array_elements(data->'items') with ordinality i
 where kind='project';
revoke all on public.ap_rooms,public.ap_measurements,public.ap_items from public,anon,authenticated;
grant select on public.ap_rooms,public.ap_measurements,public.ap_items to authenticated;
commit;
