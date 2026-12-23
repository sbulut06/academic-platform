create table ac_ingest.detail_checks(
 source text not null, external_id text not null, checked_at timestamptz not null default now(), outcome text not null check(outcome in ('metadata_match','needs_review','error')), detail_deadline date, higher_education boolean not null default false, note text not null, primary key(source,external_id), foreign key(source,external_id) references ac_ingest.candidates(source,external_id)
);
alter table ac_ingest.detail_checks enable row level security;
revoke all on ac_ingest.detail_checks from public,anon,authenticated;
create function ac_ingest.verify_grants_batch(batch_size integer default 4) returns integer language plpgsql set search_path='' as $$
declare c ac_ingest.candidates%rowtype; res extensions.http_response; p jsonb; s jsonb; d date; eligible boolean; result text; msg text; n int:=0; 
begin
 if batch_size not between 1 and 5 then raise exception 'Batch size must be 1–5'; end if;
 if not pg_try_advisory_xact_lock(7812401) then return 0; end if;
 if not exists(select 1 from ac_ingest.sources where source='grants_gov' and enabled) then return 0; end if;
 perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS','7000');
 perform extensions.http_set_curlopt('CURLOPT_CONNECTTIMEOUT_MS','3000');
 for c in select x.* from ac_ingest.candidates x left join ac_ingest.detail_checks v on v.source=x.source and v.external_id=x.external_id where x.source='grants_gov' and x.state='pending' and x.deadline>current_date and x.last_seen>now()-interval '14 days' and (v.checked_at is null or v.checked_at<now()-interval '7 days') order by v.checked_at nulls first,x.deadline,x.external_id limit batch_size loop
  d:=null;eligible:=false;result:='error';msg:='Request failed';
  begin
   select * into res from extensions.http_post('https://api.grants.gov/v1/api/fetchOpportunity',jsonb_build_object('opportunityId',c.external_id::bigint)::text,'application/json');
   if res.status<>200 or length(res.content)>2000000 then raise exception 'HTTP failure'; end if;
   p:=res.content::jsonb; s:=p#>'{data,synopsis}';
   if p->>'errorcode' is distinct from '0' or s is null then raise exception 'Invalid response'; end if;
   if s->>'responseDateStr' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}' then d:=left(s->>'responseDateStr',10)::date; end if;
   eligible:=exists(select 1 from jsonb_array_elements(s->'applicantTypes') a where a->>'id' in ('06','20'));
   if p#>>'{data,id}'=c.external_id and p#>>'{data,opportunityNumber}'=c.opportunity_number and ac_ingest.norm(p#>>'{data,opportunityTitle}')=ac_ingest.norm(c.title) and ac_ingest.norm(s->>'agencyName')=ac_ingest.norm(c.organizer) and d=c.deadline and d>current_date and eligible then
    result:='metadata_match';msg:='Detail record matches search result and university applicant code; individual, international and current announcement eligibility still need review.';
   else result:='needs_review';msg:='Detail record differs or university eligibility/date missing; do not approve without manual check.';end if;
  exception when others then result:='error';msg:='Detail request failed ('||sqlstate||')';end;
  insert into ac_ingest.detail_checks(source,external_id,checked_at,outcome,detail_deadline,higher_education,note) values(c.source,c.external_id,now(),result,d,eligible,msg) on conflict(source,external_id) do update set checked_at=excluded.checked_at,outcome=excluded.outcome,detail_deadline=excluded.detail_deadline,higher_education=excluded.higher_education,note=excluded.note;
  n:=n+1;
 end loop;
 return n;
end;$$;
revoke all on function ac_ingest.verify_grants_batch(integer) from public,anon,authenticated;
