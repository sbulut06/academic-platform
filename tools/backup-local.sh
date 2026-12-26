#!/usr/bin/env bash
# Manual, controller-owned backup. Run only on a trusted device, not CI.
set -euo pipefail
umask 077
if [[ $# != 1 ]]; then echo "Usage: bash tools/backup-local.sh /absolute/private/backup-directory" >&2; exit 2; fi
outdir=$1
[[ "$outdir" = /* && -d "$outdir" && -w "$outdir" ]] || { echo "Choose an existing private absolute directory." >&2; exit 2; }
outdir=$(cd -- "$outdir" && pwd -P)
if command -v git >/dev/null && git -C "$outdir" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "Never store backup archives in a Git working tree." >&2; exit 2
fi
: "${PGHOST:?Set PGHOST from the Supabase session pooler or direct connection details}"
: "${PGUSER:?Set PGUSER from the same connection details}"
: "${PGSSLROOTCERT:?Set PGSSLROOTCERT to the verified project CA certificate}"
[[ -r "$PGSSLROOTCERT" ]] || { echo "CA certificate must be readable." >&2; exit 2; }
export PGSSLMODE=verify-full
export PGPORT="${PGPORT:-5432}" PGDATABASE="${PGDATABASE:-postgres}"
# Do not accept credentials through command-line arguments or inherited plaintext environment values.
unset PGPASSWORD PGSERVICE PGSERVICEFILE PGOPTIONS PGHOSTADDR
for tool in pg_dump pg_restore gpg sha256sum; do command -v "$tool" >/dev/null || { echo "Missing required tool: $tool" >&2; exit 2; }; done
stamp=$(date -u +%Y%m%dT%H%M%SZ)
final="$outdir/academic-compass-$stamp.pgdump.gpg"
partial="$final.partial"
checksum="$final.sha256"
checksum_partial="$checksum.partial"
[[ ! -e "$final" && ! -e "$partial" && ! -e "$checksum" && ! -e "$checksum_partial" ]] || { echo "Backup already exists." >&2; exit 2; }
trap 'rm -f -- "$partial" "$checksum_partial"' EXIT
# One consistent snapshot: application schemas plus Supabase Auth. Dump contains personal data,
# password hashes and possibly auth-sensitive material; never write the plaintext to disk.
pg_dump --format=custom --schema=public --schema=ac_ingest --schema=ac_security --schema=auth --password \
 | gpg --symmetric --cipher-algo AES256 --output "$partial"
[[ -s "$partial" ]] || { echo "Empty encrypted backup." >&2; exit 1; }
# Decrypt only into the local archive reader; discard the contents listing.
gpg --decrypt "$partial" | pg_restore --list >/dev/null
# Move only after both commands succeed. This is format verification, not a restore test.
mv -- "$partial" "$final"
sha256sum -- "$final" > "$checksum_partial"
mv -- "$checksum_partial" "$checksum"
sha256sum --check --status "$checksum"
printf 'Encrypted archive verified: %s\nSHA-256 sidecar: %s\n' "$final" "$checksum"
