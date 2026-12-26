-- Rollback-only integration test for the staged verified-publication trigger.
begin;
do $$
declare
  eid text := '999999999999998';
  d date := current_date + 45;
  c ac_ingest.candidates%rowtype;
begin
  if not exists(select 1 from ac_ingest.sources where source='grants_gov' and enabled) then
    raise exception 'Grants.gov source must be enabled for this fixture';
  end if;
  insert into ac_ingest.candidates(source,external_id,opportunity_number,title,organizer,deadline,source_url)
  values('grants_gov',eid,'AC-AUTO-PUBLISH-ROLLBACK','Synthetic verified publication fixture','Synthetic test agency',d,'https://www.grants.gov/search-results-detail/'||eid);
  insert into ac_ingest.detail_checks(source,external_id,outcome,detail_deadline,higher_education,note)
  values('grants_gov',eid,'metadata_match',d,true,'Synthetic test only; transaction must roll back.');
  select * into c from ac_ingest.candidates where source='grants_gov' and external_id=eid;
  if c.state <> 'approved' or c.public_id <> 'grants-gov-'||eid then
    raise exception 'Verified candidate was not automatically approved';
  end if;
  if not exists(select 1 from public.ac_opportunities where id='grants-gov-'||eid and review_status='published' and source_url='https://www.grants.gov/search-results-detail/'||eid) then
    raise exception 'Verified candidate was not automatically published';
  end if;
  if not exists(select 1 from public.ac_opportunities where id='grants-gov-'||eid and summary ilike '%not confirmation that an individual student or researcher can apply directly%') then
    raise exception 'Eligibility caveat missing';
  end if;
end;
$$;
rollback;
