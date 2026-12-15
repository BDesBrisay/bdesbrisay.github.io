# Refine flight, orbital lighting and all twelve mission scenes

_2026-12-15 22:58 UTC on `starship/atlas-navigation`_

The opening pose now interpolates in camera space. A sweep across the horizon hands off to the bridge, and particle beams reveal the surface in both directions. The existing post pass, shared terrain detail and instanced trees keep the scene lightweight. The job rules, links and project data stay unchanged. Checked all twelve jobs, compared equivalent frames, recorded a continuous flight and checked all three rendering modes. Seven flows and nineteen repository tests passed. In one local Chrome run at 1000 by 670 the 95th percentile animation frame interval was 17 ms across flight, bridge and surface. The first landing still showed a 100 ms frame. Physical phone timing is unmeasured.
