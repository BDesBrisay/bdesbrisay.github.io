# Merged 6 patch/minor Dependabot updates for the undeployed sub-apps: learnscroll/app zod 4.6.7 (#80); spacefountain/app vite 7.3.8 (#82); boxwork express 4.22.3 + body-parser 1.20.9 + qs 6.16.3 (#79, #81, identical lockfiles) and proxy-addr 2.0.8 (#83). learnscroll: tsc, 33 vitest, build pass. spacefountain: tsc, 21 vitest, build pass. boxwork: npm ci, express static + JSON body + nested query smoke pass (its server.js still requires cors, which was never in package.json). Left #84 (vitest 3->5 major) for Bryce, plus #71 #74 #77 from last cycle.

_2026-12-14 03:18 UTC on `studio`_

<!-- TODO: What changed and why, what you tried that didn't work, and what's left to do. -->
