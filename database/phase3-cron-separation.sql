-- Keep collection at 07:00 Helsinki and detail checks twice hourly.
-- Both functions use the same transaction advisory lock; do not start simultaneously.
do $change$ declare j bigint; current_schedule text; begin
 select jobid,schedule into j,current_schedule from cron.job
 where jobname='academic-compass-grants-detail' and active
   and command='select ac_ingest.verify_grants_batch(4)';
 if j is null or current_schedule not in ('*/30 * * * *','10,40 * * * *') then
   raise exception 'Unexpected detail job configuration';
 end if;
 if current_schedule <> '10,40 * * * *' then
   perform cron.alter_job(j,schedule:='10,40 * * * *');
 end if;
 if not exists(select 1 from cron.job where jobid=j and schedule='10,40 * * * *' and active) then
   raise exception 'Schedule update failed';
 end if;
end $change$;
