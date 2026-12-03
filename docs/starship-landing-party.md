# Landing-party plan for the starship résumé

The ship now carries the visitor from launch to standard orbit. The next chapter would let the visitor beam down and discover how a project works on its own world. The complete résumé entry and its links should still be available as soon as the Enterprise reaches orbit.

## First mission — InspectMind.AI

Use InspectMind as the first playable landing. Its work already has a spatial sequence. An inspector collects field photos and notes, combines the evidence, and produces a report. A surface survey site can make that sequence tangible.

| Moment | What the visitor does | What they learn |
| --- | --- | --- |
| Orbital briefing | Read the role on the bridge. Choose **Beam down** beside the project links. | What InspectMind does and Bryce’s role on the project. |
| Transport | Follow a short dissolve from the console glass to a marked survey station on the surface. | The landing site belongs to the same contour-lined world visible from orbit. |
| Field station | Select a survey camera. Examine a clearly labeled demonstration photo and field note. | Camera integration and offline support helped inspectors collect evidence on site. |
| Report station | Select the report console to bring the two observations together. | The product turns field evidence into reports and supports real-time collaboration. |
| Debrief | Open the project or app links, beam back to the bridge, or continue to the next world. | Where to see the work firsthand. |

Keep the first site small enough to understand from the arrival point. Let visitors choose the two stations in either order. The project links and return control stay available throughout. Label demonstration evidence as such, and use approved project media when available.

## Implementation sequence

1. **Build one round trip.** Add a surface state for InspectMind and a small site definition keyed by its stable project ID. The current stop owns the identity, role, dates, logo and links from `PROJECTS.js`. The site definition owns the landing coordinates, authored station copy and optional media. Keep other worlds on their existing orbit route.
2. **Connect orbit to the ground.** Pick a visible landmark on the survey world. Match its palette, contour spacing and local sun direction in the surface scene. The transporter effect provides a natural handoff from planet-scale geometry to a human-scale set. Under reduced motion, switch immediately and move focus to the site heading.
3. **Make the evidence explorable.** Light and frame both stations from the arrival pad. Support tapping the objects, selecting their labeled controls by keyboard, and reading or scrolling their content on a phone. Use actual work details from the résumé. Give each station one clear purpose.
4. **Preserve the route.** Beam back restores the same stop, reading position and focused control. Continuing runs the usual departure to the next destination, with one progress increment. Handle Escape, cancelled transport, repeated taps, direct stop selection and graphics loss through the same tour state.
5. **Expand after playing the pilot.** Try Ready.net next, with a relay tower and subscriber terminal to explain the platform and its client experiences. Give each subsequent world a site only when its project record supports a distinct story.

## Acceptance for the pilot

- Start at the homeworld, jump to InspectMind, visit both stations, follow a real project link, return to the same bridge record and continue to the next stop.
- Complete that trip with touch and keyboard. At 320 CSS pixels wide, keep the record, project links and return control reachable.
- Skip or interrupt transport at either end. Verify that the destination, progress and input focus agree after every transition.
- Compare an exterior approach, the orbital briefing and the arrival pad side by side. The same landmark, project accent and lighting direction should identify the world in all three.
- Keep surface assets off the launch path. Load the pilot set on demand, reuse the existing rendering modes, and release its textures and geometries on departure. If the surface cannot load, leave the complete bridge record available.
