create table if not exists ac_ingest.admin_users (user_id uuid primary key references auth.users(id) on delete cascade, granted_at timestamptz not null default now());
alter table ac_ingest.admin_users enable row level security;
revoke all on ac_ingest.admin_users from public,anon,authenticated;
create or replace function public.ac_admin_overview() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
if auth.uid() is null or not exists(select 1 from ac_ingest.admin_users where user_id=auth.uid()) then
 return null;
end if;
return jsonb_build_object(
'pending',(select count(*) from ac_ingest.candidates where state='pending'),
'approved',(select count(*) from ac_ingest.candidates where state='approved'),
'rejected',(select count(*) from ac_ingest.candidates where state='rejected'),
'report',(select metrics from ac_ingest.weekly_reports order by week_start desc limit 1),
'queue',(select coalesce(jsonb_agg(to_jsonb(c)),'[]'::jsonb) from (select source,external_id,title,organizer,deadline,source_url,last_seen from ac_ingest.candidates where state='pending' order by deadline nulls last,external_id limit 50)c)
);
end;
$$;
revoke all on function public.ac_admin_overview() from public, anon, authenticated;
grant execute on function public.ac_admin_overview() to authenticated;
