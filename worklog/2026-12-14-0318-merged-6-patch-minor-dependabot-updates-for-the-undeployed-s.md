# Merged 6 patch/minor Dependabot updates for the undeployed sub-apps: learnscroll/app zod 4.6.7 (#80); spacefountain/app vite 7.3.8 (#82); boxwork express 4.22.3 + body-parser 1.20.9 + qs 6.16.3 (#79, #81, identical lockfiles) and proxy-addr 2.0.8 (#83). learnscroll: tsc, 33 vitest, build pass. spacefountain: tsc, 21 vitest, build pass. boxwork: npm ci, express static + JSON body + nested query smoke pass (its server.js still requires cors, which was never in package.json). Left #84 (vitest 3->5 major) for Bryce, plus #71 #74 #77 from last cycle.

_2026-12-14 03:18 UTC on `studio`_

Dependabot opened 6 more PRs against the undeployed sub-apps. Five branches were merged on `studio` with merge commits (Dependabot's commits kept, so GitHub marks the PRs merged on push). #79 and #81 carry the same express 4.22.3 lockfile; the new transitive packages (side-channel-*, call-bound, dunder-proto, math-intrinsics, ...) are the standard qs/express dependency set.

Checks: learnscroll/app `npm ci`, `tsc -b`, `vitest run` (33 passed), `vite build`. spacefountain/app `npm ci`, `tsc --noEmit`, `vitest run` (21 passed), `npm run build`. boxwork `npm ci` plus a scripted express smoke (static client, /api static, JSON body, nested query string). Site: `builtwright run --all` (2 flows) and the preview unit tests (19) pass. The live site is unchanged.

Left: #84 (vitest 3 -> 5 major) for Bryce, plus #71, #74, #77 from last cycle. boxwork/server.js requires `cors`, which isn't in its package.json, so `node server.js` fails as it did before; boxwork is not deployed.
