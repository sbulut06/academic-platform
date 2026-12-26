# Release procedure

## Branches and deployment
Production is the existing Cloudflare Worker integration on branch `test`. Develop on `staging`, then use a pull request into `test`. The `test` branch is protected; do not push directly, force-push, or bypass required protections. Do not configure production credentials or deploy from `staging`.

Before release, verify:
1. `npm test` passes.
2. `npm ci --ignore-scripts --no-audit --no-fund` completes. No account bundle is built.
3. `npm run test:browser` passes with local save/status persistence and no auth requests.
4. GitHub Regression checks and CodeQL checks pass on the exact PR head commit.
5. Cloudflare preview/build status is understood. A failed preview is not a successful deployment and must not be silently ignored.
6. Review the diff for secrets, personal data, accidental SQL/migration changes and unrelated UI changes.

After merge, confirm the expected production deployment and perform read-only smoke tests of the public catalogue, navigation, contact page and retired account route (404). Do not run live deletion, signup, email or OAuth tests against real users.

## Account retirement

Follow [the retirement plan](account-retirement.md). No production merge/deploy, provider Auth changes, secrets changes or deletion of legacy records without explicit controller approval. Preserve existing ingestion, private processing and the contact service.

## Privacy and data protection
Keep the public Privacy Notice aligned with actual processing, provider agreements, data locations, international-transfer safeguards, retention and deletion behavior. Provider request logs and backups follow provider retention periods. Do not claim GDPR certification or EEA-only processing without evidence.

Keep CV upload off. There are no account-based recommendations or automated eligibility decisions. Do not add analytics trackers without a separate purpose, notice and technical review.

## Backups and recovery
Use [backup-recovery.md](backup-recovery.md). The current plan requires a controller-run encrypted backup on a trusted private device and a restore rehearsal in an isolated environment. The script and runbook are prepared; the first live backup and restore have not been completed. Do not add paid backup services, automated backup workflows or credentials to CI without explicit approval.
