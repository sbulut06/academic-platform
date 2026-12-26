# Automatic source ingestion and publication

## Publication rule
New Grants.gov candidates are collected privately and are never published directly from the search response. The detail-verification worker independently requests the official Grants.gov detail record. The staged publication trigger publishes only when the official search and detail metadata match on external ID, opportunity number, title, agency and future deadline, and the detail record confirms one of the configured higher-education applicant categories. The source must be enabled, the candidate must be recent (last seen within 14 days), and a conservative cross-catalogue duplicate check must pass.

The public summary is generated from verified metadata and explicitly says that the check is not a guarantee of individual or international eligibility. Users must follow the official notice. Possible duplicates, stale records, mismatches, missing details and all non-matching sources remain unpublished for review. Existing 108 pending candidates are not bulk-published by this migration; only candidates that pass the detail-verification trigger after deployment can be published automatically. Existing pending candidates can pass through the normal verification queue.

## Source expansion
- Grants.gov: enabled; official public search and detail APIs; current adapter.
- EU Funding & Tenders: registered but disabled. The European Commission documents a public REST search API. A tested adapter still needs to implement its multipart query, paging, multilingual/status mapping, detail verification, and reuse/attribution review before activation.
- Research.fi: registered but disabled. API read access requires approval by the Ministry of Education and Culture; no scraping is permitted by this project.
- EURAXESS: registered but disabled. Public job/opportunity search exists, but a public read API was not verified. The documented XML feed is for institutions publishing their own vacancies, not a public catalogue harvesting API. No scraper is enabled.

## Operational safeguards
- Daily collection is scheduled separately from twice-hourly detail checks.
- No automatic publication from search results alone.
- No unverified source is enabled.
- No automatic inference that a grant is open to all countries or individuals.
- No auto-publication if duplicate, stale, expired, missing, or mismatched fields are found.
- Review queue remains for uncertain cases.
- Source adapter errors are logged without storing raw response bodies.
- A public listing must always link to the original official source.

## Rollout
The migration in `supabase/migrations/20261226130000_publish_officially_verified_grants.sql` is staged only. Apply it to a disposable database first, run `database/phase4-auto-publish-test.sql`, then apply through the controlled migration process only after approval. Do not mark the migration as production-applied merely because it exists in Git.
