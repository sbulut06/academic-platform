# Release procedure

## Branches and deployment
Production is the existing Cloudflare Worker integration on branch `test`. Develop on `staging`, then use a pull request into `test`. The `test` branch is protected; do not push directly, force-push, or bypass required protections. Do not configure production credentials or deploy from `staging`.

Before release, verify:
1. `npm test` passes.
2. `npm run build:account` completes and generated browser bundles are included.
3. `npm run test:browser` and account/signup/deletion browser tests pass.
4. GitHub Regression checks and CodeQL checks pass on the exact PR head commit.
5. Cloudflare preview/build status is understood. A failed preview is not a successful deployment and must not be silently ignored.
6. Review the diff for secrets, personal data, accidental SQL/migration changes and unrelated UI changes.

After merge, confirm the expected production deployment and perform read-only smoke tests of the public catalogue, navigation, contact page and account route. Do not run live deletion, signup, email or OAuth tests against real users.

## Membership and account functions
Self-service account deletion is implemented and has automated browser/fixture coverage. It is not proof that all live account flows have passed. Public registration remains **closed by default**. It is exposed only when the Worker account gate, Turnstile readiness/sitekey, explicit `PUBLIC_SIGNUP_READY` flag and Supabase Auth signup controls are correctly coordinated. Email verification remains required; anonymous sign-in and manual account linking remain off.

Google OAuth remains a controlled/testing configuration until the production consent screen, verified support identity, allowed domains and redirects have been reviewed. A live end-to-end test requires a dedicated disposable identity. Never use the owner account or a real member account for deletion tests.

Before changing Auth settings, verify password reset, CAPTCHA, email delivery, Google consent, exact redirect allowlist, cross-user isolation, account deletion, expired sessions and rate limits. Keep the public signup flag unset and Supabase signup disabled unless the separate privacy release gate is explicitly completed.

## Privacy and data protection
Keep the public Privacy Notice aligned with actual processing, provider agreements, data locations, international-transfer safeguards, retention and deletion behavior. Provider request logs and backups follow provider retention periods. Do not claim GDPR certification or EEA-only processing without evidence.

Keep CV upload off. Recommendations are keyword-based and do not make automated eligibility or other high-impact decisions. Do not add analytics trackers without a separate purpose, notice and technical review.

## Backups and recovery
Use [backup-recovery.md](backup-recovery.md). The current plan requires a controller-run encrypted backup on a trusted private device and a restore rehearsal in an isolated environment. The script and runbook are prepared; the first live backup and restore have not been completed. Do not add paid backup services, automated backup workflows or credentials to CI without explicit approval.
