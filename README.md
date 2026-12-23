# Academic Compass — pilot
Independent academic opportunity discovery platform. No advertising or user fees.

## Deployment
Cloudflare Workers static assets from `public/` on branch `test`. `wrangler.jsonc` declares public workers.dev URL. The client reads published listings through the Supabase Data API with a **publishable** (not secret) key. Never commit service role keys.

## Current scope
Bilingual catalogue, official source links, checked dates, deadline sorting, filters, device-local bookmarks and application tracking. Source-checked records are not endorsements or individual eligibility determinations. Profiles and authenticated bookmarks have database policies but no account UI yet. No scraping, automatic collection, platform notifications, account synchronization or legal audit yet. Do not collect sensitive data until privacy and security checks are complete.

Schema is documented in `database/core.sql`; it was applied to the Supabase project on 2026-12-23. Do not run twice. Data is managed separately in Supabase; expired deadlines automatically excluded by RLS. Review source terms before implementing periodic fetching or redistribution. Public repo contains no privileged credentials.

## Maintenance
The weekly link audit workflow uses only public catalogue data and HEAD checks against approved hosts. It reports unreachable or redirected sources and time since human review. It does not collect or publish new opportunities, change records, or scrape page content. Review results in GitHub Actions. Scheduled runs may be delayed or disabled by GitHub.
