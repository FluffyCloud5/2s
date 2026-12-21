# Keeping packages up to date, safely

The same rules as tada2you (its `docs/updates.md`; Kieran, 19 December 2026:
packages must stay up to date without him pressing anything, and a hijacked
package should have as little chance as possible). Added here on 21 December 2026.

The live Worker uses no package at all. The only one is Wrangler, the tool that
deploys it, which runs on the deploying computer with its Cloudflare login.

| Kind | When | Merges |
| --- | --- | --- |
| Security fix (Dependabot security updates) | at once, its own pull request | on its own once "Tests" passes, unless it is a big version jump |
| Small npm updates (minor, patch) | Mondays, one pull request ("packages" group), only versions out for 7 days | on its own once "Tests" passes |
| Big npm jumps (major), GitHub Actions | Mondays, after 7 days | the weekly Claude check |

Files: `.github/dependabot.yml` (what and when), `.github/workflows/dependabot-merge.yml`
(what merges itself), `.github/workflows/tests.yml` (the tests and a dry run on
every pull request and merge; job `audit`, npm audit, also every day; red on high
or critical holes).

Merging to main deploys nothing: both environments are deployed by hand (DEPLOY.md).

## Guards against hijacked packages

- **7-day wait** (`cooldown` in dependabot.yml) for every ordinary update.
  GitHub never applies it to security fixes.
- **No install scripts** (`.npmrc` `ignore-scripts=true`). This also skips npm's
  pre-/post- hooks, so package.json has none.
- **Exact versions and package-lock.json checksums.**

`test/packages.test.js` fails if the wait, the script block, exact versions or
the audit job go missing.
