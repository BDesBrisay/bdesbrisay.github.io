# Release notes

## 1.0.0

New physics core, true-scale 3D worlds, construction and failure simulation, and a buildable bench rig.

Fixed from 0.1.0:

- Drag force was used as acceleration without dividing by pellet mass.
- Drag and turnaround losses were added on top of launch power that already contained them.
- Recovered power counted only the gravity share of the returning stream.
- Coupler lift was moved off the head without slowing the pellets.
