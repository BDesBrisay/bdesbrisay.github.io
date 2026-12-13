# Merged 5 patch/minor Dependabot updates for learnscroll/app (react-router 7.18.7, lodash 4.18.1, cross-spawn 7.1.2, terser 5.51.4, fast-uri 3.1.9; PRs #72 #73 #75 #76 #78). Typecheck, 33 vitest tests, build and a browser smoke of the built app pass. Left #71 (vitest 3->5 major), #74 (katex 0.16->0.18) and #77 (workbox-build, pulls in new packages) for Bryce.

_2026-12-13 15:32 UTC on `studio`_

Dependabot opened 8 PRs against the two undeployed sub-apps (learnscroll/app, spacefountain/app). The five patch/minor lockfile bumps for learnscroll/app were merged on `studio` (merge commits keep Dependabot's own commits, so GitHub closes the PRs as merged once master is pushed). Verified with `npm ci`, `tsc -b`, `vitest run` (33 passed), `vite build`, and loading the built app in Chromium (no page errors). The live site itself is untouched: neither app is built or linked from it.

Left open for Bryce:
- #71 vitest 3 -> 5 in spacefountain/app (two majors).
- #74 katex 0.16 -> 0.18 in spacefountain/app (0.x minor, may change rendering).
- #77 serialize-javascript + workbox-build in learnscroll/app: the lockfile adds several new third-party packages (e.g. `@trickfilm400/rollup-plugin-off-main-thread`), worth a look before merging.
