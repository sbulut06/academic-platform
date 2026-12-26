# Privacy and public account release gate
23 December 2026. Comparison: Regulation (EU) 2016/679 Articles 5, 6, 12–14, 17, 20, 21, 28, 32, 44–49; Finland Data Protection Ombudsman; EURAXESS privacy statement; Academic Positions privacy policy. Do not copy their policy or assume their legal basis applies.
- Before enabling public registration, record data purposes and legal basis, provider processing agreements and transfer assessment; confirm actual database region, log and backup periods. Record retention schedule (owner approved 23 December 2026: closed-test review at end of test; closed enquiries deleted within 12 months except documented legal obligations or claims). Owner must implement regular mailbox review and verify deletion.
- Verify Google production support address, scopes, consent screen, email sender and rate limits. No personal Gmail shown to external OAuth users.
- Verify data access/export, deletion including auth identities, profile and saved rows, session revocation and backups; never delete the live owner as a test.
- Keep CV upload off. Recommendations are keyword-based only. No high-impact decisions.
- No analytics collection on account/contact pages until purpose, privacy notice, provider policy and technical safeguards are verified.
- Supabase organization is currently on the Free plan. Supabase documents that leaked-password protection (HaveIBeenPwned check) is Pro+ only, and the Free plan does not include automatic database backups. Do not claim either feature is enabled. Keep app-side password guidance, email verification, CAPTCHA/rate limiting and owner-account MFA as compensating controls; controller must set the server-side minimum password length/complexity in Auth settings where available. The first manual encrypted backup and isolated restore remain mandatory before the production release.


## Provider evidence register
The provider-by-provider evidence checklist is maintained in [provider-processing-register.md](provider-processing-register.md). Public registration must remain closed until the controller has reviewed and recorded current DPAs, subprocessors, processing locations, transfer safeguards and retention for each enabled service. The existence of this checklist does not mean the contracts or transfer assessments have been verified.
