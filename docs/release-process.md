# Release procedure
Production is the existing Cloudflare Git integration on branch test. Develop on staging, which is not the production branch. Run npm test and npm run test:browser / the Regression checks workflow on staging; verify successful browser tests before merging into test. Do not configure production credentials or deploy from staging. Browser tests use local synthetic data and mocked API requests, no live database or email changes. Test production read-only after release.

As of 26 December 2026, the test branch has protected pull requests, required checks and up-to-date branches. No direct or forced production pushes; do not bypass protections. Do not require a separate approval from the sole maintainer unless another eligible reviewer is available.

Keep contact fail-closed if Turnstile, destination or secret bindings are missing; never expose keys. Free email sending supports verified recipients only. Keep the public notice aligned with actual processing, provider arrangements, retention and transfer safeguards; controller maintains a private operations register.

Public membership and self-service account deletion are now available. Before changes to Auth, validate exact redirect URLs, CAPTCHA, email verification, reset, Google consent screen, cross-user isolation, account deletion, expired sessions and private history. Google OAuth credentials belong exclusively in Supabase Auth provider settings (not GitHub). Never test deletion with a real member or owner account. Live mail/OAuth end-to-end testing requires a disposable identity.

Use docs/backup-recovery.md for manual encrypted backup and isolated restore checks. Do not add a paid backup service without owner authorization or store dumps in the repository.
