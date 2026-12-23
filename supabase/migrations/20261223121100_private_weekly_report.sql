create table if not exists ac_ingest.weekly_reports (
week_start date primary key, generated_at timestamptz not null default now(), metrics jsonb not null
);
alter table ac_ingest.weekly_reports enable row level security;
revoke all on ac_ingest.weekly_reports from public, anon, authenticated;
create or replace function ac_ingest.capture_weekly_report() returns void language sql set search_path = '' as $$
insert into ac_ingest.weekly_reports(week_start,metrics)
select date_trunc('week',now() at time zone 'Europe/Helsinki')::date,
jsonb_build_object(
'active_listings',(select count(*) from public.ac_opportunities where review_status='published' and (deadline is null or deadline >= (now() at time zone 'Europe/Helsinki')::date)),
'country_labels',(select count(distinct country) from public.ac_opportunities where review_status='published' and (deadline is null or deadline >= (now() at time zone 'Europe/Helsinki')::date)),
'new_published_7d',(select count(*) from public.ac_opportunities where review_status='published' and created_at >= now()-interval '7 days'),
'pending',(select count(*) from ac_ingest.candidates where state='pending'),
'approved',(select count(*) from ac_ingest.candidates where state='approved'),
'rejected',(select count(*) from ac_ingest.candidates where state='rejected'),
'detail_outcomes_7d',(select coalesce(jsonb_object_agg(outcome,n),'{}'::jsonb) from (select outcome,count(*) n from ac_ingest.detail_checks where checked_at >= now()-interval '7 days' group by outcome) c),
'collection_status_7d',(select coalesce(jsonb_object_agg(status,n),'{}'::jsonb) from (select status,count(*) n from ac_ingest.runs where started_at >= now()-interval '7 days' group by status) c)
)
on conflict (week_start) do update set generated_at=now(),metrics=excluded.metrics;
$$;
revoke all on function ac_ingest.capture_weekly_report() from public, anon, authenticated;
select cron.schedule('academic-compass-weekly-report','15 5,6 * * 1',$job$select ac_ingest.capture_weekly_report() where extract(hour from now() at time zone 'Europe/Helsinki')=8$job$);
