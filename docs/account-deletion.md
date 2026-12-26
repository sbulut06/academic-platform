# Account deletion and verification runbook

## Current release posture
- Self-service account deletion is implemented in the account area. A signed-in member opens **Request account deletion**, re-authenticates, and confirms by typing `DELETE`.
- Public registration remains **closed by default**. It is exposed only when the Worker account gate, Turnstile configuration, the explicit `PUBLIC_SIGNUP_READY` flag, and Supabase Auth signup controls are all correctly enabled. Do not infer that registration is open from the presence of the signup UI or deletion controls.
- Never delete the owner account or a real member account as a test. Use dedicated disposable identities only for live end-to-end validation.

## Self-service flow
1. The member requests deletion from their authenticated account page.
2. The database derives the target solely from the authenticated JWT subject; the client must never supply another user's ID.
3. The member re-authenticates, then explicitly types `DELETE`.
4. The database removes the member's Auth identity and associated profile, saved opportunities and application-status records transactionally, and revokes refresh sessions.
5. The interface clears browser-local account state and returns the member to the signed-out state.
6. Previously issued access tokens may remain technically valid until expiry. Verify that they cannot access deleted personal records; do not claim immediate cryptographic expiry of every access token.

## Verification
- Automated browser tests cover cancellation, administrator protection, re-authentication, exact confirmation, failure recovery, Finnish UI, and client-side cleanup.
- Database tests must use isolated synthetic identities and verify owner-only access, cascade cleanup, and preservation of unrelated accounts.
- A live end-to-end test requires a dedicated disposable email account and explicit operator approval. Confirm the email, sign in, export data, request deletion, and verify that a fresh sign-in fails and no private records remain. Never use the project owner's account or a real member's account.
- A rollback-only database fixture test is not a substitute for real Auth email delivery, refresh-token revocation, or an end-to-end browser test.

## Manual requests and retention
If self-service deletion is unavailable or a member requests assistance, receive the request at the official project contact address. Verify account ownership proportionately; never ask for a password and do not request identity documents unless genuinely necessary. Confirm scope and any lawful retention exceptions, record only minimum audit facts, and respond without undue delay, normally within one month.

Closed enquiries are retained for no more than 12 months after closure unless a documented legal obligation or legal claim requires longer retention. Review the project inbox monthly, including recoverable trash, and record the review without storing unnecessary personal data. This is an operating rule, not evidence that an automated deletion job exists. Provider technical logs and backups follow the providers' own retention periods.
