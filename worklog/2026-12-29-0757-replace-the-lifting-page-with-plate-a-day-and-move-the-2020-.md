# Replace the lifting page with Plate a Day and move the 2020 page to legacy

_2026-12-29 07:57 UTC on `claude/project-thread-1kgqtc`_

`/lifting/` is now Plate a Day: a lifting log you talk to, a plan seeded from the 2020 Monday, Wednesday and Friday schedule, a streak that counts any activity, and stats set against the 2020 numbers. The 2020 page moved unchanged to `/legacy/lifting/` with a README. It had no saved data beyond the numbers in its HTML.

`lifting/ios/` wraps the same files in an iPhone app that reads workouts from Apple Health. Apple lists HealthKit for free developer accounts, so this works before a paid membership, with a rebuild every seven days. A Shortcut was considered, but sources disagree on whether it can read workouts, and a link from Shortcuts opens Safari, which does not share storage with a Home Screen app.

Tried in the simulator with sample workouts: all four arrived with heart rate, calories and distance. Not tried: a real iPhone and Watch, in-page speech recognition on an iPhone, and a live call with an API key. The prompt and schema were tried through Claude Code and read a messy note correctly.

Left to do: install on the phone, and correct the sets and reps in the plan, since the 2020 page never recorded them.
