# Merged 2 patch/minor Dependabot updates for learnscroll/app: flatted 3.6.1 (#98), @babel/plugin-transform-modules-systemjs 7.29.18 (#97). learnscroll: npm ci, typecheck, 33 vitest, build pass. Site flows 5/5 (starship timed out once at load 37, passed on rerun). Left #92 esbuild 0.28 (0.x minor), #84/#71 vitest 5 (major), #74 katex 0.18 (0.x minor), #77 workbox-build (major) for Bryce.

_2026-12-15 03:15 UTC on `studio`_

Both are lockfile-only bumps in learnscroll/app (no package.json change). Ran the learnscroll tests with coverage, which rewrites the tracked coverage/ HTML; restored those files instead of committing them.

Left for Bryce: #92 esbuild 0.27 -> 0.28 (0.x minor, can break), #84 and #71 vitest 3 -> 5 (major), #74 katex 0.16 -> 0.18 (0.x minor), #77 workbox-build 7.4.1 brings serialize-javascript 6 -> 7 (major). Dependabot force-updated #84 and #71 tonight; they are still the same vitest 5 major.
