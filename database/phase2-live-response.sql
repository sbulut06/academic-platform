create or replace function ac_ingest.ingest_response(payload jsonb) returns integer language plpgsql set search_path='' as $$
declare item jsonb; eid text; num text; title_v text; agency text; d date; n int:=0; written int;
begin
 if payload->>'errorcode' is distinct from '0' or jsonb_typeof(payload#>'{data,oppHits}') is distinct from 'array' then raise exception 'Unexpected Grants.gov response'; end if;
 if jsonb_array_length(payload#>'{data,oppHits}')>100 then raise exception 'Response exceeds configured batch'; end if;
 for item in select value from jsonb_array_elements(payload#>'{data,oppHits}') loop
  eid:=item->>'id'; num:=btrim(item->>'number'); title_v:=btrim(item->>'title'); agency:=btrim(coalesce(nullif(item->>'agencyName',''),item->>'agency')); d:=ac_ingest.parse_date(item->>'closeDate');
  if item->>'oppStatus' is distinct from 'posted' or eid is null or eid !~ '^[0-9]{1,15}$' or num is null or length(num) not between 1 and 150 or title_v is null or length(title_v) not between 3 and 500 or agency is null or length(agency) not between 2 and 250 or d is null or d<=current_date then continue; end if;
  if exists(select 1 from public.ac_opportunities o where o.id='grants-gov-'||eid or lower(split_part(split_part(o.source_url,'?',1),'#',1))=lower('https://www.grants.gov/search-results-detail/'||eid) or (ac_ingest.norm(o.title)=ac_ingest.norm(title_v) and ac_ingest.norm(o.organizer)=ac_ingest.norm(agency))) then continue; end if;
  if exists(select 1 from ac_ingest.candidates c where c.source='grants_gov' and c.external_id<>eid and (c.opportunity_number=num or (ac_ingest.norm(c.title)=ac_ingest.norm(title_v) and ac_ingest.norm(c.organizer)=ac_ingest.norm(agency)))) then continue; end if;
  insert into ac_ingest.candidates(source,external_id,opportunity_number,title,organizer,deadline,source_url)
  values ('grants_gov',eid,num,title_v,agency,d,'https://www.grants.gov/search-results-detail/'||eid)
  on conflict(source,external_id) do update set last_seen=now(),opportunity_number=excluded.opportunity_number,title=excluded.title,organizer=excluded.organizer,deadline=excluded.deadline where ac_ingest.candidates.state='pending';
  get diagnostics written=row_count; n:=n+written;
 end loop;
 return n;
end;$$;
create or replace function ac_ingest.collect_grants() returns bigint language plpgsql set search_path='' as $$
declare rid bigint; res extensions.http_response; payload jsonb; n int:=0; url text; page int; fetched_total int:=0; batch_size int; hit_count int;
begin
 select api_url into url from ac_ingest.sources where source='grants_gov' and enabled;
 if url is distinct from 'https://api.grants.gov/v1/api/search2' then raise exception 'Source disabled or invalid'; end if;
 if not pg_try_advisory_xact_lock(7812401) then raise exception 'Collection already running'; end if;
 insert into ac_ingest.runs(source) values ('grants_gov') returning id into rid;
 begin
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS','15000');
  perform extensions.http_set_curlopt('CURLOPT_CONNECTTIMEOUT_MS','5000');
  for page in 0..1 loop
  select * into res from extensions.http_post(url,jsonb_build_object('rows',100,'startRecordNum',page*100,'oppStatuses','posted','eligibilities','06|20','fundingCategories','ST|HU|ED')::text,'application/json');
  if res.status<>200 then raise exception 'Upstream HTTP status %',res.status; end if;
  if length(res.content)>2000000 then raise exception 'Oversized response'; end if;
  payload:=res.content::jsonb;
  n:=n+ac_ingest.ingest_response(payload); batch_size:=jsonb_array_length(payload#>'{data,oppHits}'); fetched_total:=fetched_total+batch_size; hit_count:=(payload#>>'{data,hitCount}')::int;
  exit when batch_size<100 or fetched_total>=hit_count;
  end loop;
  update ac_ingest.runs set finished_at=now(),status='ok',fetched=fetched_total,accepted=n,note=case when hit_count>fetched_total then 'Bounded to first 200 results' end where id=rid;
 exception when others then
  update ac_ingest.runs set finished_at=now(),status='failed',note='Collection failed: '||sqlstate where id=rid;
 end;
 return rid;
end;$$;
