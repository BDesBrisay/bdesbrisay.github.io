# Open on Homeworld and collect visits in the Jobs log

_2026-12-16 03:33 UTC on `starship/atlas-navigation`_

Homeworld opens directly with the bio, links, Jobs log and First job control. Ship view keeps the exterior scene and the option to continue the last job. Project, mission and chart links still open at their destination.

The Jobs log follows start dates in a single column with Homeworld pinned at the top. An amber icon records a visit and a green check records a win. Existing reading history and mission credit carry over. The navigation course still follows PROJECTS.js.

In portrait mode Beam down floats between the entry and navigation. A solid black backing follows the corners of the mission rail. On mobile the two ending choices are Restart and Beam me up / Next planet. The current entry is available in the Jobs log.

A phone check caught the bio reopening midway down the page after leaving a mission. The bridge now sets the scroll position when the viewscreen is visible. A return to the same job retains the original position.

All eight BuiltWright flows passed in installed Chrome using Metal. Several checks timed out under high load with the default software renderer. Inspected Chrome and WebKit screenshots at phone and desktop sizes, and completed a launch and reloaded the following stop to check persistence. Tests used simulated phone sizes.
