# Academic Compass

Academic Compass is an independent, free and ad-free academic opportunity discovery project based in Finland. It helps users discover funding, doctoral opportunities, research positions, conferences and academic mobility through links to official sources.

## Current public service
- Bilingual English/Finnish catalogue with search, filters, deadline sorting and official source links.
- Published opportunities are served through Supabase with row-level security; expired and unpublished records are not exposed as ordinary public listings.
- Browser-local saved items are available without an account. Signed-in members can synchronize saved opportunities and application statuses across devices.
- Account features include a research profile, keyword-based suggestions, saved opportunities, application-status tracking, data export and self-service account deletion.
- Account access is a controlled preview. **Public registration is closed by default** and requires coordinated Worker, Turnstile and Supabase Auth configuration. Do not treat the presence of signup/deletion UI or successful mock tests as proof that public registration or live email/OAuth is open.
- No CV upload, automated eligibility decision, application submission, advertising or paid user tier.

## Data pipeline and review
- Grants.gov metadata is collected into a private Supabase ingestion schema.
- Pending candidates are checked against official detail responses in small batches. Metadata matching is not a full eligibility assessment.
- Candidates are never published automatically. A project administrator must inspect the original announcement, deadline, applicant eligibility and source terms before approving a listing.
- Private ingestion, review queues, health records and weekly reporting are restricted to privileged database functions and administrator access.
- The active cron schedules and current operational state are documented in [phase 3 verification](docs/phase3-verification.md).

## Privacy and security
- Supabase is hosted in Frankfurt, Germany. Public listing access is separated from authenticated profile and saved-record access by RLS policies.
- Members can access only their own profile and saved records. Account deletion derives the target from the authenticated session and requires re-authentication plus explicit `DELETE` confirmation.
- Contact and signup protections use Cloudflare Turnstile when their corresponding account/contact gates are enabled. Secrets belong in provider settings, never in the repository or client bundle.
- The project does not install client-side analytics trackers. Provider request/security logs and provider backups may still process technical data under their own retention policies.
- Review the [Privacy Notice](https://academic-compass.org/privacy) and [Terms](https://academic-compass.org/terms) before using account functions. Provider DPA and international-transfer evidence is tracked separately in [provider processing register](docs/provider-processing-register.md).

## Development and release
- Production is the existing Cloudflare Worker integration on branch `test`. Develop on `staging`; release through a reviewed pull request after automated checks pass.
- Static assets live in `public/`; Worker routing and build settings are in `worker.mjs` and `wrangler.jsonc`.
- Run `npm test`, `npm run build:account`, and `npm run test:browser` before release. GitHub Actions also runs regression checks and CodeQL analysis.
- Dependabot checks npm and GitHub Actions dependencies weekly.
- Never put service-role keys, database passwords, OAuth secrets, private correspondence or user data in GitHub.

## Backups
The current free Supabase plan has no provider-scheduled database backups. The project includes a manual encrypted backup script and an isolated restore procedure in [backup and recovery](docs/backup-recovery.md). The script has not been run against the live database; the controller must perform and verify the first backup on a trusted private device. Do not create a paid service or automated backup without explicit approval.

## Repository layout
- `src/`: account and application modules.
- `public/`: deployed static site and generated browser bundles.
- `worker.mjs`, `wrangler.jsonc`: Cloudflare Worker and deployment configuration.
- `database/`, `supabase/migrations/`: schema and migration history. Do not reapply historical SQL to production.
- `tests/`: automated unit, browser, account and database-fixture tests.
- `docs/`: operational runbooks, release gates and verification records.
