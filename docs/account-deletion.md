# Verified account deletion runbook
Never delete the owner account or any real member account as a test. Public registration and self-service deletion are now available (26 December 2026). Use disposable identities only for end-to-end validation.
1. Receive an account deletion request at the official contact address. Verify account ownership proportionately (e.g. authenticated request plus confirmation from the registered address); never solicit a password or identity document unless genuinely necessary.
2. Confirm scope and any lawful retention exceptions. Record only minimum audit facts, not raw credentials or CVs.
3. For a dedicated disposable test identity only, verify profile and saved records exist, revoke sessions and delete via Supabase Auth admin dashboard, then verify records cascade, fresh sign-in fails, and old token cannot access owned data. Supabase JWTs can remain valid until expiry: verify session revocation and RLS.
4. For an approved real request, repeat with the correct account identifier. Verify removal from Auth, profile, saved items, and associated correspondence; review backups/logs with provider retention. Inform the requester about browser-local records and backups, and respond without undue delay, normally within a month.
5. Keep recorded test results, retention and transfer documentation, and verification of the Google consent screen. Self-service deletion is available; verify the user-facing flow with a disposable identity. A transactional database fixture test is not a full live browser or mail test.

Closed enquiries: owner confirmed maximum 12 months after closure, except documented legal obligations or claims. Owner reviews the mailbox monthly, deletes eligible records including trash, and records the review without storing unnecessary personal data. This is an approved operating rule, not evidence that a deletion job has been configured.

