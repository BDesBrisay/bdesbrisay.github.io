# Unify Homeworld and Ship view and keep the bridge facing forward

_2026-12-16 04:31 UTC on `starship/atlas-navigation`_

Ship view shares Homeworld’s résumé, links, Jobs log and selected course. Engage flies to the first job. Ship view keeps orbit and zoom, while the bridge stays at the forward console. The hull uses merged rigid geometry, layered plating and new lighting. Chrome at 1440 × 900 used 56 WebGL draw calls per exterior frame, down from 181, with about 60 fps in both samples. The test does not isolate other processes. All nine BuiltWright flows passed in installed Chrome with Metal. Phone checks cover reopening the résumé and closing a shared chart. WebKit checks covered small screens and rendering modes. All 19 preview tests and the mission catalog check passed.
