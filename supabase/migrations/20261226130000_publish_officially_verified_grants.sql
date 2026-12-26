-- Automatically publish only Grants.gov opportunities whose search and official
-- detail metadata have been independently matched by verify_grants_batch().
-- This migration is staged in Git only; it has NOT been applied to Supabase.
begin;

create or replace function ac_ingest.publish_verified_grant()
returns trigger
language plpgsql
security definer
set search_path=''
as $$
declare
  c ac_ingest.candidates%rowtype;
  v_public_id text;
begin
  if new.source <> 'grants_gov'
     or new.outcome <> 'metadata_match'
     or new.higher_education is distinct from true
     or new.detail_deadline is null
     or new.detail_deadline <= current_date then
    return new;
  end if;

  select * into c
  from ac_ingest.candidates
  where source=new.source and external_id=new.external_id
  for update;

  if not found or c.state <> 'pending'
     or not exists(select 1 from ac_ingest.sources src where src.source=c.source and src.enabled)
     or c.deadline is distinct from new.detail_deadline
     or c.deadline <= current_date
     or c.last_seen < now() - interval '14 days'
     or c.source_url <> 'https://www.grants.gov/search-results-detail/' || c.external_id then
    return new;
  end if;

  -- Conservative cross-source duplicate guard: do not auto-publish ambiguous records.
  if exists (
    select 1 from public.ac_opportunities o
    where lower(rtrim(split_part(split_part(o.source_url,'?',1),'#',1),'/')) = lower(c.source_url)
       or (ac_ingest.norm(o.title)=ac_ingest.norm(c.title)
           and ac_ingest.norm(o.organizer)=ac_ingest.norm(c.organizer))
  ) then
    update ac_ingest.candidates
       set review_note='Automatic publication withheld: possible existing catalogue duplicate.'
     where source=c.source and external_id=c.external_id;
    return new;
  end if;

  v_public_id := 'grants-gov-' || c.external_id;

  insert into public.ac_opportunities
    (id,title,category,organizer,country,mode,summary,source_url,deadline,
     source_checked_at,review_status,tags)
  values
    (v_public_id,c.title,'funding',c.organizer,'United States','unknown',
     'This opportunity was automatically checked against the official Grants.gov search and detail records. The official record confirms that the notice is posted, the deadline matches, and an eligible higher-education institution applicant category is listed. This is institution-level funding information, not confirmation that an individual student or researcher can apply directly. Applicants must read the official notice for institution, country, partnership, individual, cost, and submission restrictions.',
     c.source_url,c.deadline,now(),'published',
     array['research funding','institutional-applicant','official-source-verified','eligibility-check-required'])
  on conflict (id) do nothing;

  if exists(select 1 from public.ac_opportunities where id=v_public_id and review_status='published') then
    update ac_ingest.candidates
       set state='approved',
           review_note='Automatically published after official detail metadata match. Individual and international eligibility remain subject to the official notice.',
           reviewed_at=now(),
           public_id=v_public_id
     where source=c.source and external_id=c.external_id and state='pending';
  end if;
  return new;
end;
$$;

revoke all on function ac_ingest.publish_verified_grant() from public, anon, authenticated;

drop trigger if exists ac_auto_publish_verified_grants on ac_ingest.detail_checks;
create trigger ac_auto_publish_verified_grants
after insert or update of outcome, detail_deadline, higher_education
on ac_ingest.detail_checks
for each row execute function ac_ingest.publish_verified_grant();

-- Register additional official sources, but keep them disabled until a separately
-- implemented and tested adapter/permission exists. No unsupported scraping.
insert into ac_ingest.sources(source,api_url,documentation,reuse_note,enabled)
values
 ('eu_funding_tenders',
  'https://api.tech.ec.europa.eu/search-api/prod/rest/search?apiKey=SEDIA',
  'https://ec.europa.eu/info/funding-tenders/opportunities/portal/screen/support/apis',
  'Official EU public REST search API. Adapter, pagination, status mapping, multilingual fields, licensing review and automated verification still required.',
  false),
 ('research_fi',
  'https://research.fi/api/',
  'https://research.fi/en/service-info',
  'Official Finnish Research Information Hub. API read access requires approval by the Ministry of Education and Culture; do not scrape or enable before approval.',
  false),
 ('euraxess',
  'https://euraxess.ec.europa.eu/jobs',
  'https://euraxess.ec.europa.eu/contact-us',
  'Official portal offers public search pages, but no public read API was verified. Documented XML feed is for institutions publishing their own vacancies, not a public harvesting API. No scraping adapter enabled.',
  false)
on conflict (source) do update
set api_url=excluded.api_url,
    documentation=excluded.documentation,
    reuse_note=excluded.reuse_note,
    enabled=false;

commit;
