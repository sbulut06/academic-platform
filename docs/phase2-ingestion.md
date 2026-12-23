# Academic Compass — ingestion (phase 2)

This is a private database pipeline, not a public listing feed. The Cloudflare static frontend remains unchanged.

## Sources and reuse
- [Grants.gov public search API](https://www.grants.gov/api/api-guide), [search2](https://www.grants.gov/api/common/search2), [filter codes](https://grants.gov/api/status-codes): no keys required. Collect only factual title, agency, dates, opportunity number, ID and official URL. No attachments, descriptions, logos, personal contacts or API tokens are stored. [US government copyright guidance](https://www.usa.gov/government-copyright): third-party content may be protected. Individual eligibility and original pages must be reviewed before publication; US grants are not necessarily available to international applicants.
- [EU Funding & Tenders API](https://ec.europa.eu/info/funding-tenders/opportunities/portal/screen/support/apis) and [EC reuse notice](https://commission.europa.eu/legal-notice_en): public API and general CC BY 4.0 for EU-owned content, source attribution and exceptions apply. Registered but disabled until a separately tested adapter and source-specific review exist.
- [Research.fi](https://research.fi/en/service-info): read API access requires Ministry approval. Disabled; no scraping.

## Operation
The Supabase cron job `academic-compass-grants-daily` runs daily at 05:17 UTC. It requests up to two pages (200 records total), restricting search to posted opportunities, higher education applicant classes, and education/humanities/research categories. No paid API or external credentials. If a batch exceeds 200, the run notes the cap. A free-tier project may pause or have quota limits; check job health. Errors are recorded without storing raw responses.

Admin-only SQL Editor (project owner), not public API:

```sql
select * from ac_ingest.runs order by id desc limit 10;
select external_id, title, organizer, deadline, source_url, last_seen
from ac_ingest.candidates where state='pending' and deadline>current_date
order by deadline;
```

Open the official source page, confirm the record remains open, deadline, funding type, institution and geographic eligibility, and original terms. Write a concise original summary with eligibility caveats; do not copy source descriptions. Do not approve if any detail is unreliable. Only after manual checks:

```sql
-- Replace placeholders after actual review; do not execute as-is.
select ac_ingest.approve_grant('EXTERNAL_ID', date 'YYYY-MM-DD',
  'Original summary and eligibility caveats...',
  'Reviewed official page and eligibility; confirmed publisher, deadline and restrictions...');
-- or:
select ac_ingest.reject_grant('EXTERNAL_ID', 'Reason for rejection...');
```

ID and opportunity number uniqueness, normalized title/organization, and existing public record checks reject duplicates. Pending records may refresh; approved/rejected states do not auto-change. Candidates older than 14 days or with a stale/mismatched deadline cannot be approved. Closed opportunities are not collected; this is not a guarantee of continued availability. Existing public listings retain their prior audit process. Manual approval is not automated verification of full eligibility.

To pause: `select cron.unschedule('academic-compass-grants-daily');`. To disable source approvals and collection as well, set `ac_ingest.sources.enabled=false` for `grants_gov`. No changes to public HTML/CSS/JS. SQL files are migration archives; do not reapply to production. Rollback-only fixture tests are in phase2-test.sql.

The first live test returned 129 results and staged 128 pending candidates (one did not pass validation). No unreviewed candidates published. Test fixture transaction rolled back.
