# Merged 6 patch/minor Dependabot updates for learnscroll/app (undeployed sub-app): vitest + @vitest/coverage-v8 4.1.12 (#90), brace-expansion 5.1.4 (#89), browserslist 4.29.6 (#88), js-yaml 4.3.3 (#87), baseline-browser-mapping 2.11.44 (#86), source-map-js 1.3.0 (#85). npm ci, 33 vitest, vite build pass; eslint shows the same 2 pre-existing errors as master. Site: builtwright run --all (5 flows) and preview tests pass.

_2026-12-14 15:43 UTC on `studio`_

Health check after Bryce's 30551b9 (starship star chart routes and field notes): live site serves the new starship.html (byte-identical to master), home, /projects/ and /starship.html load with no page errors or failed requests, pages-build-deployment succeeded. Dependabot branches merged on studio with merge commits so GitHub marks the PRs merged on push. #86 and #88 overlap on baseline-browser-mapping and merged cleanly. Left for Bryce: #84, #71 (vitest majors), #74 (katex 0.16->0.18), #77 (workbox-build).
