# Account-free release review, 27 December 2026

Production already serves the account-free catalogue. This staging change only updates bilingual copy, returns keyboard focus after resetting fields and adds a regression assertion. Keep the existing source policy URL. Review the dates before release. Revert this commit to undo these edits without touching records.

## Data and editorial controls

- Keep favourites and application statuses in the current browser profile. Clearing browser data loses them. Do not copy legacy server records into browser storage.
- The previous account service included a public beta. Include it when reviewing residual data, access requests and retention. The retired UI and revoked table grants do not prove provider shutdown or deletion. See [retirement](account-retirement.md) and [provider register](provider-processing-register.md).
- Before publishing, verify source terms, organiser, eligibility, opening and closing times, destination and review date. Keep future calls distinguishable from open calls. Use original summaries and preserve third-party notices. See [Finland review](finland-listings-2026-12-26.md).

## Rights and dependencies

No blanket licence is granted by this review. Reserve only rights held by the project. Preserve third-party rights, statutory exceptions and upstream licence terms. Review provenance separately for brand assets before redistribution.

The current npm lockfile lists Playwright and playwright-core under Apache-2.0 and optional fsevents under MIT. These are test dependencies. Do not relicense them or omit applicable copyright, licence or NOTICE files when redistributing. No runtime npm package is declared. Cloudflare Turnstile and Supabase remain external services subject to their own terms.

## Repository visibility decision

Keep current visibility pending separate approval. GitHub Free private repositories draw on a shared monthly compute allowance and lose public-only protections including free CodeQL scanning. Verify current plan, branch rules, required checks, artifact retention, billing limits and Cloudflare Git app access before any switch. Do not remove required security checks to make a build pass. Check rollback and preview access separately. No visibility change or new workflow is part of this review.

- [Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)
- [Plan features](https://docs.github.com/en/get-started/learning-about-github/githubs-plans)
- [CodeQL availability](https://docs.github.com/en/code-security/reference/code-scanning/troubleshoot-analysis-errors/private-repository-enablement)
- [Workers Git integration](https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/)
- [Workers build limits](https://developers.cloudflare.com/workers/ci-cd/builds/limits-and-pricing/)

## Verification

13 Node tests passed. An isolated Chromium run with synthetic records and external requests blocked except for local fixtures passed at 320, 375, 390, 430, 768, 1024, 1280 and 1920 CSS pixels. This is not a real-device or legal compliance certification. Verify CI, preview and publication approval per [release procedure](release-process.md).
