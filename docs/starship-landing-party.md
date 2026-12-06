# The Atlas Expedition

Each project on Bryce’s starship résumé is a campaign chapter. Read the role and links on the bridge, beam directly to the surface, operate the first instrument, then use its reading at the second terminal. A successful transmission adds the project to the captain’s log. The navigator lets visitors skip a mission or return to an earlier world at any time. [Play the campaign](https://bdesbrisay.github.io/starship.html)

The field controls support two ways to travel. Selecting a station or the current objective moves the camera there automatically. Visitors can also walk with WASD, drag to look, tap visible ground to move, and use **Overview** to return to the arrival view. The map shows the player and both stations. Reduced motion makes assisted approaches and transport instantaneous.

## Add a job

Add a record with a unique, permanent `id` to [PROJECTS.js](../PROJECTS.js). Its array position sets the chapter order. The bridge uses its title, description, role, dates, image and links. A two-station survey using that record appears automatically, including for projects with no logo. The hosted site reads the files directly.

To author a particular mission, add a matching key to [starship/missions.json](../starship/missions.json). For example, a project with the ID `weather-lab` could use this entry. Replace the example debrief with verified résumé facts before publishing.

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
    "check": {
      "reading": "Source · north buoy",
      "prompt": "Which source belongs on the report?",
      "options": ["North buoy", "East pier"],
      "answer": 0,
      "hint": "Use the transmitter name on the receiver."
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
| `steps` | Two instruments in order. Visitors can inspect either one and always reach the project links. |
| `check` | Optional decision at the second station. The zero-based `answer` identifies the correct response. A wrong answer shows the hint and keeps the acquired reading. Omit it for a two-action mission. |
| `variants` | Alternatives inherit the base assignment. Supply only fields that differ. A variant’s `steps` and `check` each replace the entire base field. Set `check` to `null` to remove the decision. |
| `revision` | Defaults to 1. Increase it when replacing a mission’s objectives and you want a fresh progress record. |

A link such as `starship.html#mission=ready&variant=polar-handoff` opens that assignment. Use `#orbit=ready` for its bridge briefing. The original `#landing-party` link opens InspectMind’s ridge survey. [Play the polar handoff](https://bdesbrisay.github.io/starship.html#mission=ready&variant=polar-handoff)

## Progress and assets

The captain’s log is local to the visitor’s browser. It remembers the last stop and the number of objectives completed per project, variant and revision. Completing two versions of one project earns one campaign credit. Replay lets visitors repeat an assignment while keeping the completed log.

The four distant landscapes and two close material maps are compressed WebP assets in [starship/worlds](../starship/worlds). The ship, bridge, terrain, equipment, map, weather and camera paths are generated or rendered in the browser. The panoramic feed is requested for the selected world. Its 3D equipment and close materials are created on landing and released on departure. The text mission and project links also work without WebGL.

Run `node starship/check.mjs` to validate the catalog. When distributing a standalone copy after editing the job or mission data, run `node starship/check.mjs --sync-offline` to refresh its embedded records. Include the `starship/worlds` directory beside the page for the photographic landscapes.
