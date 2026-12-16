The LCARS résumé keeps its three missing-image fallbacks in starship.html to preserve the shared homepage catalog. Run npm test and BuiltWright sequentially because both use port 8081.
Verify the warp flow with motion enabled when changing the helm. The Career log replaces the old route picker on both the bridge and the ground, and Homeworld has no badge.
The Jobs log orders rows by start date. Target [data-project] in browser flows because the flight course still follows PROJECTS.js. A visit is independent of mission completion.
Ship view (#ship) and the fixed forward bridge (#orbit=bio) both select Homeworld at index zero. Open it with startAt(homeRoute) after finishing a tour because travelTo ignores the already selected stop.
Homeworld now starts on #ship. On #ship the bottom-right #next-stop opens #orbit=bio. On the bridge it starts the first job. Swiveling hides the reading panel without rebuilding it, so check that Face forward preserves the scroll position.
The Starship bio uses its own wording. Keep the 2011 and 2016 start years dynamic in formatBio and check both views in the exterior flow.
