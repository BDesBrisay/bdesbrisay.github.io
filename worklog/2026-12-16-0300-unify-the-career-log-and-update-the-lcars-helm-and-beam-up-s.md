# Unify the Career log and update the LCARS helm and beam-up sequence

_2026-12-16 03:00 UTC on `starship/atlas-navigation`_

The résumé now shares the viewer with the planet. On wide screens it fills the left side, and on phones it scrolls below the planet. The fixed Beam down action sits above the animated helm. The same Career log opens Homeworld and all twelve jobs from the bridge or a mission. Only the mission status has an LCARS rail.

Beam me up restores the current project. Next planet plays the transporter effect before flight. With reduced motion the destination opens directly. A real-time flight exposed a reference to the old route meter, and rapid log changes exposed a shader compilation race. Removed the obsolete update and deferred disposal of a departing scene until its shader programs finish compiling.

All eight BuiltWright flows and 19 preview tests passed. The catalog has twelve authored missions and two alternate assignments. Reviewed Chrome and WebKit captures, checked the helm at 30 viewport sizes and exercised 36 quick log jumps. Mobile checks used browser emulation. The published homepage and npm component library are unchanged.
