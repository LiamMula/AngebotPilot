-- Isolated test database, after 001_schema.sql. All fixtures roll back.
begin;
insert into auth.users(id) values ('10000000-0000-4000-8000-000000000001'),('10000000-0000-4000-8000-000000000002'),('10000000-0000-4000-8000-000000000003');
insert into public.ap_companies values ('20000000-0000-4000-8000-000000000001','Test A'),('20000000-0000-4000-8000-000000000002','Test B');
insert into public.ap_members values
('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','owner'),
('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002','editor'),
('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000003','viewer');
insert into public.ap_records(company_id,kind,local_id,data)
select id,'project','p','{"id":"p","customer":{},"rooms":[{}],"items":[{}]}'::jsonb from public.ap_companies where id::text like '20000000-0000-4000-8000-00000000000%';
set local role authenticated;
do $$
declare a uuid:='20000000-0000-4000-8000-000000000001';
 b uuid:='20000000-0000-4000-8000-000000000002';
 doc jsonb:='{"id":"p","customer":{},"rooms":[{}],"items":[{}]}';
begin
 perform set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
 if (select count(*) from public.ap_records)<>1 or (select count(*) from public.ap_rooms)<>1 then raise exception 'isolation';end if;
 insert into public.ap_records(company_id,kind,local_id,data) values(a,'settings','default','{}');
 begin
  perform public.ap_save(b,'project','p',1,doc);
  raise exception 'foreign write';
 exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
 for i in 1..100 loop perform public.ap_reserve(a); end loop;
 begin perform public.ap_reserve(a); raise exception 'limit bypass';
 exception when raise_exception then if sqlerrm<>'limit' then raise;end if;end;
 if public.ap_save(a,'project','p',1,doc)<>2 then raise exception 'editor';end if;
 begin
  perform public.ap_save(a,'settings','default',1,'{}');
  raise exception 'settings write';
 exception when insufficient_privilege then null;end;
 begin
  perform public.ap_save(a,'project','p',1,doc);
  raise exception 'stale revision accepted';
 exception when raise_exception then if sqlerrm<>'revision_conflict' then raise;end if;end;
 perform set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',true);
 begin perform public.ap_reserve(b); raise exception 'foreign allowance';
 exception when insufficient_privilege then null;end;
 if (select count(*) from public.ap_items)<>1 then raise exception 'reader';end if;
 begin
  insert into public.ap_records(company_id,kind,local_id,data) values(a,'customer','x','{}');
  raise exception 'viewer insert';
 exception when insufficient_privilege then null;end;
 begin
  perform public.ap_save(a,'project','p',2,doc);
  raise exception 'viewer write';
 exception when insufficient_privilege then null;end;
end $$;
rollback;
