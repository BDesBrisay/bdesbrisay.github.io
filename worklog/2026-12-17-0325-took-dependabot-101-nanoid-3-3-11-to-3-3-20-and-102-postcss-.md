# Took Dependabot #101 (nanoid 3.3.11 to 3.3.20) and #102 (postcss 8.5.6 to 8.5.35) in learnscroll/app

_2026-12-17 03:25 UTC on `studio`_

Two patch bumps from Dependabot, lockfile only, cherry-picked onto the latest master as 62682fa and 0e94c14. Neither PR has CI checks, so the check is local: `npm ci`, `npm run build` and vitest (33) pass in learnscroll/app.

The site itself is unchanged; all 9 flows pass. With the Mac's load near 25, starship, starship-exterior and starship-jobs hit the 60 s per-test timeout on the first run. On rerun starship and starship-exterior passed, and starship-jobs passed with a 150 s timeout (67 s). Nothing on the Starship pages changed, so this is load, not a regression.

Left for Bryce: Dependabot majors #71, #74, #77, #84, #92.
