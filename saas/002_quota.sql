begin;
create table public.ap_usage (
 company_id uuid references public.ap_companies on delete cascade,
 month_utc date not null, calls integer not null check(calls between 1 and 100),
 primary key(company_id,month_utc)
);
alter table public.ap_usage enable row level security;
revoke all on public.ap_usage from public,anon,authenticated;
create function public.ap_reserve(tenant uuid) returns integer
language plpgsql security definer set search_path='' as $$
declare used integer;
begin
 perform 1 from public.ap_members where company_id=tenant and user_id=auth.uid()
 and role in ('owner','editor') for share;
 if not found then raise insufficient_privilege; end if;
 insert into public.ap_usage values(tenant,date_trunc('month',now() at time zone 'UTC')::date,1)
 on conflict(company_id,month_utc) do update set calls=public.ap_usage.calls+1
 where public.ap_usage.calls<100 returning calls into used;
 if used is null then raise exception 'limit'; end if;
 return used;
end $$;
revoke all on function public.ap_reserve(uuid) from public,anon;
grant execute on function public.ap_reserve(uuid) to authenticated;
commit;
