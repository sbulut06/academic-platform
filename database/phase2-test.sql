begin;
do $$
declare p jsonb; d text := to_char(current_date+30,'MM/DD/YYYY'); n int; result text; 
begin
 if exists(select 1 from pg_roles where rolname in ('anon','authenticated') and has_schema_privilege(oid,'ac_ingest','USAGE')) then raise exception 'API schema access'; end if;
 if exists(select 1 from pg_roles where rolname in ('anon','authenticated') and has_table_privilege(oid,'ac_ingest.candidates','SELECT')) then raise exception 'API candidate read'; end if;
 if exists(select 1 from pg_roles where rolname in ('anon','authenticated') and has_function_privilege(oid,'ac_ingest.approve_grant(text,date,text,text)','EXECUTE')) then raise exception 'API grant publish'; end if;
 if ac_ingest.parse_date('02/30/2027') is not null then raise exception 'Invalid date accepted'; end if;
 p:=jsonb_build_object('errorcode',0,'data',jsonb_build_object('oppHits',jsonb_build_array(
 jsonb_build_object('id','999999999999991','number','AC-TEST-ROLLBACK','title','Academic Compass synthetic rollback fixture','agencyName','Test agency only','closeDate',d,'oppStatus','posted'),
 jsonb_build_object('id','999999999999992','number','AC-TEST-ROLLBACK','title','Duplicate synthetic fixture','agencyName','Test agency only','closeDate',d,'oppStatus','posted'),
 jsonb_build_object('id','999999999999993','number','AC-TEST-EXPIRED','title','Expired synthetic fixture','agencyName','Test agency only','closeDate','01/01/2000','oppStatus','posted'),
 jsonb_build_object('id','999999999999994','number','AC-TEST-CLOSED','title','Closed synthetic fixture','agencyName','Test agency only','closeDate',d,'oppStatus','closed'))));
 n:=ac_ingest.ingest_response(p);
 if n<>1 then raise exception 'Validation or duplicate failure: %',n; end if;
 perform ac_ingest.ingest_response(p);
 if (select count(*) from ac_ingest.candidates where opportunity_number like 'AC-TEST-%')<>1 then raise exception 'Idempotence failure'; end if;
 if exists(select 1 from public.ac_opportunities where id='grants-gov-999999999999991') then raise exception 'Automatic publication'; end if;
 begin
  perform ac_ingest.approve_grant('999999999999991',current_date+31,'Synthetic test summary only, never persisted','Synthetic evidence only for rollback test');
  raise exception 'Wrong deadline accepted' using errcode='23514';
 exception when raise_exception then null; end;
 result:=ac_ingest.approve_grant('999999999999991',current_date+30,'Synthetic test summary only, never persisted','Synthetic evidence only for rollback test');
 if result<>'grants-gov-999999999999991' or not exists(select 1 from ac_ingest.candidates where external_id='999999999999991' and state='approved') then raise exception 'Approval failure'; end if;
 begin
  perform ac_ingest.approve_grant('999999999999991',current_date+30,'Synthetic test summary only, never persisted','Synthetic evidence only for rollback test');
  raise exception 'Repeated approval accepted' using errcode='23514';
 exception when raise_exception then null; end;
end;$$;
rollback;