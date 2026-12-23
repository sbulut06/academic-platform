create table ac_ingest.health_reports (
 report_at timestamptz primary key default now(), pending int not null, approved int not null, rejected int not null, published int not null, detail_matches int not null, detail_errors int not null, expired_published int not null, last_collection_status text, last_collection_at timestamptz
);
alter table ac_ingest.health_reports enable row level security;
revoke all on ac_ingest.health_reports from public,anon,authenticated;
create function ac_ingest.record_health() returns void language sql set search_path='' as $$
 insert into ac_ingest.health_reports(pending,approved,rejected,published,detail_matches,detail_errors,expired_published,last_collection_status,last_collection_at)
 select (select count(*) from ac_ingest.candidates where state='pending'),(select count(*) from ac_ingest.candidates where state='approved'),(select count(*) from ac_ingest.candidates where state='rejected'),(select count(*) from public.ac_opportunities where review_status='published'),(select count(*) from ac_ingest.detail_checks where outcome='metadata_match'),(select count(*) from ac_ingest.detail_checks where outcome='error'),(select count(*) from public.ac_opportunities where review_status='published' and deadline<current_date),(select status from ac_ingest.runs order by id desc limit 1),(select finished_at from ac_ingest.runs order by id desc limit 1);
$$;
revoke all on function ac_ingest.record_health() from public,anon,authenticated;
select cron.schedule('academic-compass-grants-detail','37 * * * *','select ac_ingest.verify_grants_batch(4)');
select cron.schedule('academic-compass-health','50 5 * * *','select ac_ingest.record_health()');
