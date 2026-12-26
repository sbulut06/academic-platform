# Manual encrypted backup and recovery
The existing free Supabase plan has no provider scheduled backups. Do not buy a plan, create a new paid project, or put a database password, dump or user data into GitHub, CI, email, chat, logs or a shared drive. This is a manual procedure; no new recurring workflow is created.

## First backup (controller's private device)
1. Use a trusted device with a private encrypted backup destination. Install official PostgreSQL client tools (pg_dump and pg_restore, version at least the database major version), GnuPG and Bash if not installed. Windows users can use an appropriate Bash environment with the client tools and GPG installed.
2. In Supabase dashboard, use Connect and the Direct or Session pooler (port 5432, not transaction pooler) connection details. Obtain the project CA certificate from Supabase; verify its origin. Set PGHOST, PGPORT, PGUSER, PGDATABASE and PGSSLROOTCERT in a local terminal, without embedding a DB password or connection URL with a password in commands. Confirm the selected connection is the intended project. Never send credentials in chat.
3. Run `bash tools/backup-local.sh /absolute/private/backup-directory`. The client prompts for the existing database password and GPG prompts for an independent strong passphrase. Keep the passphrase separately in the controller's password manager. The script streams an encrypted archive, checks the decrypted archive listing without printing contents, and fails closed on errors. No plaintext dump file should be created. Keep an independent encrypted copy on a controller-controlled device.
4. Record backup time, archive size, encrypted location, result and owner; no credentials in the record. A successfully listed archive is not a proven restore. The archive captures the current application schemas and Auth in one snapshot, not storage objects, provider configuration, signing keys, OAuth settings, secrets, cron schedules or all roles/extensions.
5. Proposed frequency: weekly and before risky updates; retain only the necessary backups (proposed 30 days), review with controller. Keep a separate private deletion ledger and reapply valid deletion requests before reopening a restored service. Do not implement automatic deletion until the controller approves retention.

## Isolated restore test
Use the official Supabase CLI backup/restore and Auth user migration instructions for a compatible isolated environment. Never restore into live production for a test. Treat the archive as sensitive and use a local encrypted workspace. Inspect the archive with pg_restore --list, plan app schema and Auth data restoration against the target's managed schema; do not overwrite managed Auth schema definitions blindly. Preserve RLS and permissions; revalidate privileges and all ownership constraints before exposing Data API. Restore provider settings (SMTP, CAPTCHA, only exact redirect allowlist, OAuth, email confirmation, rate limits, secure domain), cron schedules, extension support and Worker secrets from the authorized providers; do not copy credentials into the source repo. Users may need to sign in again because new projects use different signing keys. Reapply valid deletion requests, verify user isolation and account deletion on disposable fixtures, verify public listings and then record a successful restore. Only the controller may authorize a live restore. Keep the old encrypted archive until successful recovery is verified.

Official references:
- https://supabase.com/docs/guides/platform/backups
- https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore
- https://supabase.com/kb/troubleshooting/migrating-auth-users-between-projects

The backup script now writes a SHA-256 sidecar after validating the encrypted archive with `pg_restore --list`. The checksum detects later file corruption but is not a substitute for the GPG integrity check or an isolated restore.

Status: script and procedure prepared; actual backup/restore require the controller's local connection and have not yet been performed.
