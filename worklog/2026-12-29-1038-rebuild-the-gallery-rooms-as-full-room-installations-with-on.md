# Rebuild the gallery rooms as full-room installations with one standard block of words

_2026-12-29 10:38 UTC on `gallery-room`_

Bryce's review: the rooms were sloppy and crowded, the portrait had lost its colour, the bio was hidden, and names and fonts changed from room to room.

Every room now has the same block (logo, one-line name, tagline, job, dates, links, small plaque that zooms up), in one typeface and one size. The portrait is ASCII in full colour and the whole bio is on the first wall. Fulcrum, Greenline, InspectMind, Ready, Howlix, Appearix, Real Identities and Harvix were rebuilt. New pieces: Donedingo's wooden sun, Presearch's glass-cube magnifying glass, Magnify.Progress's voting-booth flag. Those last three are Claude's ideas and wait for Bryce.

Found on the way: with reduced motion on, a tiny CSS transition made the page measure the plaque in its old place, so it hung too low. Taking a room down while its materials compiled threw an error from three.js. Both are fixed. The flows now use the graphics card on a Mac; without it starship-flight and gallery-room run out of time on a busy machine.

Left to do: test in Safari, Firefox and on a real phone, and decide whether another page should link to the gallery.
