create schema ac_ingest;
revoke all on schema ac_ingest from public, anon, authenticated;
create extension if not exists http with schema extensions;
create extension if not exists pg_cron;
create table ac_ingest.sources (
 source text primary key, api_url text not null, documentation text not null, reuse_note text not null, enabled boolean not null default false
);
insert into ac_ingest.sources values ('grants_gov','https://api.grants.gov/v1/api/search2','https://www.grants.gov/api/api-guide','Public search API, factual metadata only; no descriptions, attachments, contact data or logos; human review required.',true);
create table ac_ingest.runs (
 id bigint generated always as identity primary key, source text not null references ac_ingest.sources, started_at timestamptz not null default now(), finished_at timestamptz, status text not null default 'running' check(status in ('running','ok','failed')), fetched int, accepted int, note text
);
create table ac_ingest.candidates (
 source text not null references ac_ingest.sources, external_id text not null check(external_id ~ '^[0-9]{1,15}$'), opportunity_number text not null, title text not null, organizer text not null, deadline date not null, source_url text not null, first_seen timestamptz not null default now(), last_seen timestamptz not null default now(), state text not null default 'pending' check(state in ('pending','approved','rejected')), review_note text, reviewed_at timestamptz, public_id text references public.ac_opportunities(id), primary key(source,external_id), unique(source,opportunity_number), unique(source_url),
 check(source_url = 'https://www.grants.gov/search-results-detail/' || external_id)
);
alter table ac_ingest.sources enable row level security;
alter table ac_ingest.runs enable row level security;
alter table ac_ingest.candidates enable row level security;
revoke all on all tables in schema ac_ingest from public, anon, authenticated;
revoke all on all sequences in schema ac_ingest from public, anon, authenticated;
create function ac_ingest.norm(v text) returns text language sql immutable strict set search_path='' as $$select regexp_replace(lower(v),'[^[:alnum:]]','','g')$$;
create function ac_ingest.parse_date(v text) returns date language plpgsql immutable strict set search_path='' as $$
declare d date;
begin
 if v !~ '^[0-9]{2}/[0-9]{2}/[0-9]{4}$' then return null; end if;
 d:=make_date(substring(v,7,4)::int,substring(v,1,2)::int,substring(v,4,2)::int);
 return d;
exception when datetime_field_overflow or invalid_datetime_format then return null;
end;$$;
create function ac_ingest.ingest_response(payload jsonb) returns integer language plpgsql set search_path='' as $$
declare item jsonb; eid text; num text; title_v text; agency text; d date; n int:=0; written int;
begin
 if payload->>'errorcode' is distinct from '0' or jsonb_typeof(payload#>'{data,oppHits}') is distinct from 'array' then raise exception 'Unexpected Grants.gov response'; end if;
 if jsonb_array_length(payload#>'{data,oppHits}')>100 then raise exception 'Response exceeds configured batch'; end if;
 for item in select value from jsonb_array_elements(payload#>'{data,oppHits}') loop
  eid:=item->>'id'; num:=btrim(item->>'number'); title_v:=btrim(item->>'title'); agency:=btrim(item->>'agencyName'); d:=ac_ingest.parse_date(item->>'closeDate');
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
create function ac_ingest.collect_grants() returns bigint language plpgsql set search_path='' as $$
declare rid bigint; res extensions.http_response; payload jsonb; n int; url text;
begin
 select api_url into url from ac_ingest.sources where source='grants_gov' and enabled;
 if url is distinct from 'https://api.grants.gov/v1/api/search2' then raise exception 'Source disabled or invalid'; end if;
 if not pg_try_advisory_xact_lock(7812401) then raise exception 'Collection already running'; end if;
 insert into ac_ingest.runs(source) values ('grants_gov') returning id into rid;
 begin
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS','15000');
  perform extensions.http_set_curlopt('CURLOPT_CONNECTTIMEOUT_MS','5000');
  select * into res from extensions.http_post(url,'{"rows":100,"startRecordNum":0,"oppStatuses":"posted","eligibilities":"06|20","fundingCategories":"ST|HU|ED"}','application/json');
  if res.status<>200 then raise exception 'Upstream HTTP status %',res.status; end if;
  if length(res.content)>2000000 then raise exception 'Oversized response'; end if;
  payload:=res.content::jsonb;
  n:=ac_ingest.ingest_response(payload);
  update ac_ingest.runs set finished_at=now(),status='ok',fetched=jsonb_array_length(payload#>'{data,oppHits}'),accepted=n where id=rid;
 exception when others then
  update ac_ingest.runs set finished_at=now(),status='failed',note='Collection failed: '||sqlstate where id=rid;
 end;
 return rid;
end;$$;
create function ac_ingest.approve_grant(eid text, checked_deadline date, reviewed_summary text, evidence text) returns text language plpgsql set search_path='' as $$
declare c ac_ingest.candidates%rowtype; pid text;
begin
 perform pg_advisory_xact_lock(7812401);
 lock table public.ac_opportunities in share row exclusive mode;
 select * into c from ac_ingest.candidates where source='grants_gov' and external_id=eid for update;
 if not found or c.state<>'pending' or c.deadline<=current_date or c.deadline is distinct from checked_deadline or c.last_seen<now()-interval '14 days' then raise exception 'Candidate not eligible for approval'; end if;
 if evidence is null or length(btrim(evidence))<30 or reviewed_summary is null or length(btrim(reviewed_summary))<25 then raise exception 'Manual eligibility, official source and deadline review required'; end if;
 if not exists(select 1 from ac_ingest.sources where source=c.source and enabled) then raise exception 'Source disabled'; end if;
 pid:='grants-gov-'||eid;
 if exists(select 1 from public.ac_opportunities o where o.id=pid or lower(rtrim(split_part(split_part(o.source_url,'?',1),'#',1),'/'))=lower(c.source_url) or (ac_ingest.norm(o.title)=ac_ingest.norm(c.title) and ac_ingest.norm(o.organizer)=ac_ingest.norm(c.organizer))) then raise exception 'Possible duplicate'; end if;
 insert into public.ac_opportunities(id,title,category,organizer,country,mode,summary,source_url,deadline,source_checked_at,review_status,tags)
 values(pid,c.title,'funding',c.organizer,'United States','unknown',reviewed_summary,c.source_url,checked_deadline,now(),'published',array['research funding']);
 update ac_ingest.candidates set state='approved',review_note=evidence,reviewed_at=now(),public_id=pid where source=c.source and external_id=eid;
 return pid;
end;$$;
create function ac_ingest.reject_grant(eid text, reason text) returns void language plpgsql set search_path='' as $$
begin
 if reason is null or length(btrim(reason))<10 then raise exception 'Reason required'; end if;
 update ac_ingest.candidates set state='rejected',review_note=reason,reviewed_at=now() where source='grants_gov' and external_id=eid and state='pending';
 if not found then raise exception 'Pending candidate not found'; end if;
end;$$;
revoke all on all functions in schema ac_ingest from public, anon, authenticated;
DO $$declare f record; begin for f in select p.oid::regprocedure as signature from pg_proc p join pg_depend d on d.objid=p.oid and d.classid='pg_proc'::regclass join pg_extension e on e.oid=d.refobjid and d.refclassid='pg_extension'::regclass where e.extname='http' and d.deptype='e' loop execute 'revoke execute on function '||f.signature||' from public, anon, authenticated'; end loop; end;$$;