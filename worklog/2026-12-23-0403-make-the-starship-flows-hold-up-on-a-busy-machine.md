# Make the Starship flows hold up on a busy machine

_2026-12-23 04:03 UTC on `studio`_

Test-only change. The jobs flow holds Climb and Descend until the altitude changes instead of for a fixed time, and also checks the climber is still off the ground. A page stall while descending made the old flow fail with "No signal" (2 of 2) and the new one passes (2 of 2). The starship and jobs flows now have a 3 minute limit instead of 1. Both passed 3 of 3 at 6x CPU slowdown and 3 of 3 at normal speed, then all 11 flows passed together.
