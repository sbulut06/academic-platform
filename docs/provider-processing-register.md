# Provider processing and international-transfer register

> Historical account configuration and evidence. The account-free staging transition supersedes the proposed public account launch. See [account retirement](account-retirement.md); outstanding provider and retention obligations remain applicable.

Status checked: 26 December 2026. This is an evidence register, not a claim of GDPR certification or completed legal review.

## Current providers

| Provider | Service and data categories | Known location / transfer note | Evidence required before public account launch | Status |
|---|---|---|---|---|
| Cloudflare | DNS, CDN, Worker hosting, security controls, Turnstile, mail routing; request metadata and technical/security logs | Account and service-specific processing locations must be checked in the Cloudflare dashboard and current contract. Global edge processing may involve transfers outside the EEA. | Confirm applicable DPA, current subprocessor list, international transfer mechanism and supplementary-measures assessment; record log retention and Turnstile processing. | Account-owner verification pending |
| Supabase | PostgreSQL database, Auth, account profiles, saved records, application statuses, technical logs | Project database region is Frankfurt, Germany. This does not by itself prove every support, telemetry, log or backup processing operation remains in the EEA. | Confirm signed/accepted DPA, subprocessors, support access, log/backup retention, backup region and transfer safeguards. | Project region verified; contract evidence pending |
| Google | Optional Google OAuth authentication and account profile claims | Google service processing and account configuration may involve global processing. | Confirm production OAuth consent screen, requested scopes, support contact, published privacy information, DPA applicability and transfer safeguards. | Production OAuth review pending |
| Resend | Private correspondence inbox and transactional verification/recovery email | Configured sending domain is Ireland-region; sending region does not establish all inbox, support, log or backup storage locations. | Confirm DPA, data locations, subprocessors, retention/deletion behavior, transfer safeguards and whether the service is configured as expected. | Account-owner verification pending |

## Controller actions before enabling public registration

1. Open each provider's current legal/contract settings using the project owner's account. Download or record the applicable DPA and version/effective date; do not paste secrets or private contract credentials into GitHub.
2. Record the provider entity, service, role (processor/subprocessor), processing purpose, data categories, data subjects, locations, subprocessors and retention periods.
3. For any processing outside the EEA, identify the applicable GDPR Chapter V transfer mechanism (for example, adequacy decision or SCCs), the relevant module, transfer impact assessment and supplementary measures where needed. Do not assume a provider's generic statement automatically resolves the project's specific transfer assessment.
4. Confirm the provider's deletion, backup, security-incident notification and data-subject request support procedures.
5. Keep a dated evidence copy in the controller's private records. Do not commit signed contracts, personal correspondence or account credentials to this public repository.
6. Reconcile this register with the public Privacy Notice and the actual enabled product configuration before public registration is enabled.

## Current security configuration observations

- Supabase organization plan was read as Free on 26 December 2026. Official Supabase documentation states leaked-password protection is available on Pro and above; it is not configurable on the current Free plan. The project therefore cannot claim HaveIBeenPwned password screening. Official plan references: https://supabase.com/docs/guides/auth/password-security and https://supabase.com/pricing.
- Supabase Free does not provide automatic database backups. The project must use the manual encrypted local backup procedure and prove an isolated restore before public launch. Official references: https://supabase.com/kb/faqs/platform/free-plan-backups and https://supabase.com/docs/guides/platform/backups.
- Supabase dashboard showed an authenticator MFA method configured with 10 recovery codes available. GitHub account page showed SMS/Text message successfully configured. Cloudflare MFA status was not independently verified in the available read-only panel context. Owner reports all three accounts' MFA setup is complete; retain that as an owner assertion until Cloudflare's account security page is checked.

## Release decision

Public registration remains closed by default until the controller has reviewed and recorded the evidence above, verified lawful bases and retention, tested account export/deletion and live email/OAuth with disposable identities, and approved the release. A database region, a successful code test, or a provider's generic privacy page is not proof that all GDPR processor and transfer obligations are satisfied.

This register is operational documentation only and is not legal advice.
