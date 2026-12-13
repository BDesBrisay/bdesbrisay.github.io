# Set up builtwright

_2026-12-13 03:27 UTC_

Added the config, a starter flow, the roadmap and this work log.

Config points at the existing preview server (`npm run start`, 127.0.0.1:8081). Two flows: the home page resume and the Vibe Projects link. Repo-only files are excluded from the Jekyll build in `_config.yml` so they don't get published. Left out the generated GitHub workflow (the push token lacks the `workflow` scope) and the AGENTS.md section (that file belongs to pocket-agent).
