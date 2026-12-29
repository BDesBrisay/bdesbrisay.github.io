# Add gallery.html, the résumé as a slideshow of gallery rooms

_2026-12-25 04:57 UTC on `gallery-room`_

A new page at /gallery.html shows the résumé one full-page room at a time. Each project gets its own set (colour, walls, floor, light and furniture) around an original artwork, with the words from PROJECTS.js or PROFILE_V3 on the wall. The last room hangs one piece from every project together. Visitors page through with the wheel, a swipe, the arrow keys or the row of ticks, and can read the label or look closely. The view shifts only slightly with the mouse.

Every project has five artworks to choose from, 65 in all. /gallery.html?choose opens a tray that flips through them, keeps picks and notes in that browser and copies them as text. PICKS in gallery-room/works.js decides which one visitors see; until Bryce picks, it holds a line-up chosen for variety.

The rooms follow nine reference pictures from Bryce: near-black back walls, coloured sides lit from above, mirror floors, and the art as the brightest thing. The artworks differ in medium, shape and size (a medal, a porthole, a triptych, neon, a tapestry), each with its own size in works.js. Previous, next and every other control sit on one rail under the room.

The rooms are lit by tracing light on the graphics card while the visitor looks, and wall, floor and frame materials are drawn there at true size, so there are few image files. Seven of the artworks are photographs of scenes that do not exist, rendered ahead of time by gallery-room/darkroom/.

A first version, a museum of connected rooms with doorways, plaques and a guide, was replaced before it shipped: its rooms were too alike. The wall text is real HTML because the camera never turns, so the wall is always a plain rectangle on screen and the text can be glued to it.

If the graphics card drops the page it reloads once in the same room, then falls back to the plain page. A press before the first room has loaded waits its turn.

Checked in Chromium only, on emulated phone sizes. Left to do: try Safari, Firefox and a real phone, pick the artworks, and link the page from somewhere. The short bio lives in both index.html and PROFILE.js.
