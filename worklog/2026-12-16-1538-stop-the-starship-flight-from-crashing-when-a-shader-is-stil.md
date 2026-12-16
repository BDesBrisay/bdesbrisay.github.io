# Stop the Starship flight from crashing when a shader is still compiling as the ship leaves the scene (starship-flight flow was failing since 0e58eec)

_2026-12-16 15:38 UTC on `studio`_

The starship-flight flow failed on every run since 0e58eec added `prepareView`, which warms the Homeworld and bridge shaders with `compileAsync` on the first frame. Starting a flight while those shaders were still compiling disposed some of their materials; three.js r178's `compileAsync` poll then read `currentProgram.isReady()` from a material with no program, threw an uncaught TypeError from its timer and never resolved (so that view was never warmed again).

`makeScene` now replaces `gl.compileAsync` with the same poll that treats a material without a program as finished. Both callers (`prepareView` and the landing-site compile) get it. Proof: starship-flight failed at b434aac and passes now; all 9 flows and 19 preview tests pass with 1 worker.

Nothing left.
