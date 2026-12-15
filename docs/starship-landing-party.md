# The Atlas Expedition

The opening action goes straight to Bryce’s bio. Each bridge record opens with the contribution, role, dates and project links. Select either field note on the glass to read it immediately. **Full résumé entry** opens the original description and skills on the same glass. **Next project** sends the ship into a pinpoint of light before the approach to the next world. The flight shows the destination and two optional stories. **Read now** skips the flight. The career log jumps directly to any project. [Play the tour](https://bdesbrisay.github.io/starship.html)

Each of the twelve authored projects also has an optional away mission. [Wash Pip’s car at Soapely](https://bdesbrisay.github.io/starship.html#mission=soapely) by dragging across the dirt or holding Space. Finish for a tip or choose **Skip job** at any point. Pip reacts to the condition of the car before you return to the booking experience on the bridge. **Beam up now** skips the reaction. Escape takes the same two steps. Only finishing adds credit, and leaving a replay keeps earned credit. See the [story plan](starship-stories.md) for the other eleven pitches.

On the other planets, operate an instrument and choose which part of Bryce’s work to read about. The terminal records the chosen note and brings it back to the bridge when you beam up. Read the other note, beam back to the résumé, or fly on. For example, the Ready.net harbor relay opens notes on the subscriber portal and developer tools. [Visit Ready.net](https://bdesbrisay.github.io/starship.html#orbit=ready)

The field controls support two ways to travel. Selecting a station or the current objective moves the camera there automatically. Visitors can also walk with WASD, drag to look, tap visible ground to move, and use **Overview** to return to the arrival view. The map shows the player and both stations. Reduced motion makes assisted approaches and transport instantaneous.

## Choose a course

Open **Explore projects** at launch or **Star chart** on the bridge or surface. Choose a focus, select a planet, and use **Read now** for the entry or **Fly to project** for an approach. Banking left or right, tapping a signal, or using the arrow keys selects a field note for arrival. With reduced motion enabled, the chart opens the entry directly and both notes are available on the bridge. [Preview Ready.net on the mobile route](https://bdesbrisay.github.io/starship.html#chart=mobile&project=ready)

The chart follows the order in `PROJECTS.js`. Mobile includes React Native, iOS, Android and Mobile Application tags. Full stack requires both Frontend and Backend tags. Founder looks for “founder” in the role. An empty route disappears. Select All projects to browse the entire résumé. Closing the chart cancels a preview, while choosing a destination applies the course to Previous, Next, and the career log. The URL preserves the course and selected project.

Copy the address after selecting a field note on the bridge to share that exact example, such as [the component library at Ready.net](https://bdesbrisay.github.io/starship.html#course=mobile&orbit=ready&note=2). The link uses the note's position in the project record. Select the same note again to return to the summary.

## Add a job

Add a record with a unique, permanent `id` to [PROJECTS.js](../PROJECTS.js). Its array position sets the chapter order. The bridge uses its title, description, role, dates, image and links. A two-station survey using that record appears automatically, including for projects with no logo. The hosted site reads the files directly.

To author a particular mission, add a matching key to [starship/missions.json](../starship/missions.json). For example, a project with the ID `weather-lab` could use this entry. Replace the example lead, notes and debrief with facts from the résumé.

```json
{
  "weather-lab": {
    "title": "The midnight observation",
    "biome": "alpine",
    "rig": "array",
    "seed": 312,
    "brief": "Acquire the weather buoy and send its reading to the coast.",
    "steps": [
      {
        "label": "Buoy receiver",
        "action": "Acquire the buoy",
        "result": "The receiver has a lock on the north buoy."
      },
      {
        "label": "Weather desk",
        "action": "Route the reading",
        "result": "The desk files the reading with the coastal station."
      }
    ],
    "reading": "North buoy · coastal station",
    "record": {
      "lead": "I built the weather station’s observation and reporting tools.",
      "notes": [
        {"title": "Field capture", "text": "Describe how you built the observation tool."},
        {"title": "Reporting", "text": "Describe the reporting experience you delivered."}
      ]
    },
    "debrief": "Describe what you actually built for this project.",
    "variants": [
      {
        "id": "coastal-shift",
        "title": "Coastal shift",
        "biome": "harbor",
        "seed": 37,
        "brief": "Pick up the north buoy from the harbor exchange."
      }
    ]
  }
}
```

## Configure the assignment

| Field | Effect |
| --- | --- |
| `biome` | `caldera`, `harbor`, `alpine`, or `metro`. Selects the panorama, light, weather, ground finish and surrounding infrastructure. |
| `rig` | `scanner`, `array`, `mill`, `drone`, `beacon`, or `vault`. Selects the physical source instrument and its response. The second station carries the project’s mark and mission readout. |
| `seed` | A repeatable numeric seed for layout and scenery. The project ID supplies a seed when omitted. |
| `activity` | Omit for a survey. Use `"wash"` for the guided car wash instead of `steps`. Supply a short `brief`, a `customer` name and three entries in `endings` named `clean`, `partial` and `left`. Each has a spoken `line` and a `receipt` label. All three return to the first note in `record`. See `soapely` in the catalog. |
| `steps` | Two instruments in order for a survey. Visitors can inspect either one and always reach the project links. |
| `record` | Optional first-person `lead` and two `notes`, each with a short `title` and factual `text`. The lead appears in the chart and on the bridge. On the surface a visitor chooses a note after using the first instrument. Both choices earn the same mission credit. Without a record, the bridge reads directly from the project description. |
| `reading` | Optional instrument reading shown after the first operation. |
| `check` | For assignments without field notes. Optional decision at the second station. The zero-based `answer` identifies the correct response. A wrong answer shows the hint and keeps the acquired reading. Omit it for a two-action mission. |
| `variants` | Alternatives inherit the base assignment. Supply only fields that differ. A variant’s `steps`, `record` and `check` each replace the entire base field. Set `check` to `null` to remove the decision. |
| `revision` | Defaults to 1. Increase it when replacing a mission’s objectives and you want a fresh progress record. |

A link such as `starship.html#mission=ready&variant=polar-handoff` opens that assignment. Use `#orbit=ready` for its bridge briefing. The original `#landing-party` link opens InspectMind’s ridge survey. [Play the polar handoff](https://bdesbrisay.github.io/starship.html#mission=ready&variant=polar-handoff)

## Progress and assets

The captain’s log is local to the visitor’s browser. It remembers opened résumé entries, the last stop, the selected field note and the objectives completed per project, variant and revision. Previously saved missions keep their credit and open on the first note until a visitor chooses one. Completing two versions of one project earns one campaign credit. Replay lets visitors repeat an assignment while keeping the completed log.

The four distant landscapes and two close material maps are compressed WebP assets in [starship/worlds](../starship/worlds). The ship, bridge, terrain, equipment, map, weather and camera paths are generated or rendered in the browser. The panoramic feed is requested for the selected world. Its 3D equipment and close materials are created on landing and released on departure. The text mission and project links also work without WebGL.

Run `node starship/check.mjs` to validate the catalog. When distributing a standalone copy after editing the job or mission data, run `node starship/check.mjs --sync-offline` to refresh its embedded records. Include the `starship/worlds` directory beside the page for the photographic landscapes.
