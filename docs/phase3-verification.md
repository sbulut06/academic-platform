# Phase 3 — ingestion verification and current operations

## Current live schedules
The following Supabase cron jobs were read from `cron.job` on 26 December 2026. All four were active:

| Job | UTC schedule | Local Helsinki guard | Purpose |
|---|---|---|---|
| `academic-compass-grants-daily` | `0 4,5 * * *` | Runs only when local hour is 07 | Daily Grants.gov collection |
| `academic-compass-grants-detail` | `10,40 * * * *` | None | Verify up to four pending records per batch |
| `academic-compass-health` | `0 5,6 * * *` | Runs only when local hour is 08 | Daily health snapshot |
| `academic-compass-weekly-report` | `15 5,6 * * MON` | Runs only when local hour is 08 | Weekly report capture |

The duplicate UTC triggers are guarded by Helsinki local time to avoid running twice across the intended local hour. Review the actual `cron.job` definition after any schedule or timezone change.

## Latest recorded ingestion
The latest database run inspected on 26 December 2026 was successful: 129 records fetched and 108 accepted into the private candidate pipeline. An earlier 23 December run fetched 129 and accepted 128. Acceptance means pipeline validation only; it is not publication or a decision that a grant is eligible. No unreviewed candidate is automatically published.

Admin-only inspection:
```sql
select * from ac_ingest.runs order by started_at desc limit 10;
select external_id, title, organizer, deadline, source_url, last_seen
from ac_ingest.candidates
where state='pending' and deadline>current_date
order by deadline;
select * from cron.job order by jobid;
select * from cron.job_run_details order by start_time desc limit 20;
```

## Verification and publication controls
- The detail verifier compares official source identifiers and factual metadata; it is not a full eligibility assessment.
- Pending candidate data, source configuration, detail checks, run logs, health reports and weekly reports remain in private schemas.
- Ordinary `anon` and `authenticated` roles have no execution permission on ingestion functions. Public users cannot access the private queue.
- Only a privileged administrator may inspect candidates and approve or reject them after opening the original announcement and checking deadline, institution, funding type, geographic and applicant restrictions, and source terms.
- Never copy long descriptions, attachments or personal contact details into the public catalogue. Publish only a concise original summary, factual details and the official source URL.
- Do not interpret a successful metadata match as confirmation that a call remains open or that a particular applicant is eligible.

## Health and recovery
Use the health report and cron run history to distinguish a scheduler failure from a valid run with zero accepted candidates. Investigate stale source records, failed API calls, duplicates and date mismatches before changing the pipeline. Pause the named cron job only if necessary and document the reason.

The manual encrypted backup script and isolated restore process are documented in [backup-recovery.md](backup-recovery.md). A live backup and restore test have not yet been performed. Do not describe the database as backed up until the controller completes and verifies the first archive and an isolated restore rehearsal.
