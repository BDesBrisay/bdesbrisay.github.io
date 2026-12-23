# Patched picomatch, vitest 3 and fflate in the two undeployed sub-apps and triaged the open Dependabot alerts

_2026-12-23 21:01 UTC on `studio`_

All 20 open alerts are in learnscroll/app and spacefountain/app, which are not built or deployed. Pages serves their raw source only, so none affects the live site.

Fixed, lockfile only:
- learnscroll/app: picomatch 4.0.7 and 2.3.2 (#28, #29, #30, #31).
- spacefountain/app: picomatch 4.0.7 (#62), vitest 3.2.7 (#67, critical). Also fflate 0.8.4, which npm audit lists but GitHub does not.

Left for Bryce:
- PR #71 or #84 (same vitest 3 to 5 bump, only one is needed): #118, #120, #144, #162, #163.
- PR #77 (serialize-javascript 6 to 7): #25, #46, #160.
- PR #74 (katex 0.16 to 0.18): #164.
- PR #92 (esbuild 0.27 to 0.28): #68, spacefountain only.
- No PR: #54 (esbuild in learnscroll), and #178, #179, #181 (glob and minimatch, held back by workbox-build, which still asks for glob 11).

Checks: `npm ci`, build and unit tests in both apps (33 and 21 passed). In the full flow run 8 of 11 timed out with the Mac's load above 160. Run one at a time, 6 passed, then starship-exterior and starship-flight passed on a second try. No site file changed.
