# The Atlas Expedition

The tour opens on **Homeworld** in [**Ship view**](../starship.html#ship) above Earth. The bio counts professional experience from 2016 and learning from 2011. **Boring Resume** opens the printable résumé alongside links to GitHub, LinkedIn and the contact form. Choose **Enter the bridge** in the lower right to take a seat at the forward console. Once aboard, **Next planet / Fulcrum** starts the default course. On a filtered course the button names its first destination.

Outside, drag or use the arrow keys to orbit the ship. Pinch, scroll or press + and − to zoom. **Reset view** in Settings restores the original angle.

On the [**bridge**](../starship.html#orbit=bio), drag across the scene or use the left and right arrow keys to swivel. **Look around** turns you toward the command seats and tactical rail. **Face forward** or Escape brings you back to the same place in the entry. Reduced motion makes the turn instant. **Ship view** in the upper right returns to the exterior. Both Homeworld views offer **Resume** in the Jobs log once you’ve opened a job.

Each project opens on the main viewer beside its planet. The phone layout puts the planet above the entry. Scroll the résumé to read the original description, skills, project links and optional field notes. **Beam down** sends the away team. On phones it floats between the scrollable text and the navigation row. **Next** sends the ship into a pinpoint of light before the approach to the next world. The flight shows the destination and two optional stories. **Read now** skips the flight. The Jobs log jumps directly to any project. [Play the tour](https://bdesbrisay.github.io/starship.html)

All twelve projects have a [playable job](starship-stories.md). **Skip job** works from the first frame. A short reaction plays on the planet. The **Beam me up / Next planet** button beams the crew up and flies to the next project on the chosen course. **Finish tour** appears at the last stop. Reduced motion skips the travel animation. **Restart** keeps earned credit. To read the current entry again, open **Jobs log** and choose the résumé entry at the bottom. Desktop users can also choose **Back to bridge**. Escape skips the job, then opens the project.

The tower, bridge inspection and polling station share a guided third-person camera. Hold the forward or reverse action to move and release to stop. Detailed tasks switch to close-ups. All controls are available in the scene or the bottom action bar. Settings offers **Tap to start** for moving or installing equipment. Tap again to stop. Keyboard players can use W and S to move, E and Q for actions, R to replay, or Space or Enter on a focused control.

**Jobs log** opens from the lower left of the bridge and the upper left on the ground. Press J to open or close it. Homeworld stays pinned above a timeline ordered by start year and month, earliest first. The meter counts distinct jobs visited across all courses. Homeworld has its own icon outside that count. Reading an entry or landing directly fills its icon in amber. Completing the mission turns it green and adds a check. Skipping leaves the visit and any previous win intact. Choose a row to read a project from the bridge or play a mission on the ground. Donedingo marks each completed task on its vertical checklist before enabling Launch.

New projects without an authored job and the two legacy survey variations use two stations. Choosing a station moves the camera there automatically. WASD and drag provide manual controls in those surveys.

## Choose a course

Open **Star chart** from the bridge, Ship view or the Jobs log. Choose a focus, select a planet, and use **Read now** for the entry or **Fly to project** for an approach. Banking left or right, tapping a signal, or using the arrow keys selects a field note for arrival. With reduced motion enabled, the chart opens the entry directly and both notes are available on the bridge. [Preview Ready.net on the mobile route](https://bdesbrisay.github.io/starship.html#chart=mobile&project=ready)

The chart follows the order in `PROJECTS.js`. Mobile includes React Native, iOS, Android and Mobile Application tags. Full stack requires both Frontend and Backend tags. Founder looks for “founder” in the role. An empty route disappears. Select All projects to browse the entire résumé. Closing the chart cancels a preview, while choosing a destination applies the course to Previous and Next. The Jobs log always includes the entire timeline. The URL preserves the course and selected project.

Copy the address after selecting a field note on the bridge to share that exact example, such as [the component library at Ready.net](https://bdesbrisay.github.io/starship.html#course=mobile&orbit=ready&note=2). The link uses the note's position in the project record. Select the same note again to close it. The full entry stays open.

## Add a job

Add a record with a unique, permanent `id` to [PROJECTS.js](../PROJECTS.js). Its array position sets the chapter order. The bridge uses its title, description, role, dates, image and links. A two-station survey using that record appears automatically, including for projects with no logo. The hosted site reads the files directly. Supply an image that reads clearly on a dark background. The page uses the project image, with fallbacks for [Fulcrum](https://www.withfulcrum.com/), Greenline and Harvix in the site’s images folder.

The controls use static markup and styles from Asteria LCARS Classic 0.8.3. The library’s transparent corner uses separate stem, band and inner radius values. Only the mission controls have a decorative rail. The live project and task status sit inside its top band. The three helm instruments share a curved desk and use cached canvas artwork for their keys and labels. Font, icon and component licenses are embedded in the page.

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

For a guided job, copy an existing activity from [the catalog](../starship/missions.json) and keep its ending keys. The activity selects the 3D set and controls. The default experience for a new ID without an activity is the survey in the example above. To implement a new mechanic, register the activity and required ending keys in `starship/check.mjs`, then add its interaction to `beginEpisode` and its 3D set to `buildEpisode` in the page. Soapely has its own continuous spray controller. Add a browser flow for the new mechanic, including the exit.

| Field | Effect |
| --- | --- |
| `biome` | `caldera`, `harbor`, `alpine`, or `metro`. Selects the panorama, light, weather, ground finish and surrounding infrastructure. |
| `rig` | `scanner`, `array`, `mill`, `drone`, `beacon`, or `vault`. Selects the physical source instrument and its response. The second station carries the project’s mark and mission readout. |
| `seed` | A repeatable numeric seed for layout and scenery. The project ID supplies a seed when omitted. |
| `activity` | Optional guided job. Available values are `claim`, `dip`, `camera`, `tower`, `call`, `tasks`, `wash`, `flyer`, `crow`, `vote`, `door` and `library`. |
| `action`, `brief`, `hint` | Short button text, objective and instructions. The wash provides its own device-specific hint and button. |
| `customer`, `endings` | Speaker and a set of outcomes. Each outcome needs a one-line `line` and `receipt`. Use `left` for skipping. Copy any additional keys for the chosen activity. |
| `steps` | Two instruments in order for a survey. Visitors can inspect either one and always reach the project links. |
| `record` | Optional first-person `lead` and two `notes`, each with a short `title` and factual `text`. The chart uses the lead. The main viewer shows the full project description. In a two-station survey a visitor chooses a note after using the first instrument. Both choices earn the same mission credit. Without a record, the bridge reads directly from the project description. |
| `reading` | Optional instrument reading shown after the first operation. |
| `check` | For assignments without field notes. Optional decision at the second station. The zero-based `answer` identifies the correct response. A wrong answer shows the hint and keeps the acquired reading. Omit it for a two-action mission. |
| `variants` | The two existing alternatives open as surveys and inherit the base record. Supply only fields that differ. A variant’s `steps`, `record` and `check` each replace the entire base field. Set `check` to `null` to remove the decision. |
| `revision` | Defaults to 1. Increase it when replacing a mission’s objectives and you want a fresh progress record. |

A link such as `starship.html#mission=ready&variant=polar-handoff` opens that assignment. Use `#orbit=ready` for its résumé entry. The original `#landing-party` link opens InspectMind’s bridge inspection. [Play the polar handoff](https://bdesbrisay.github.io/starship.html#mission=ready&variant=polar-handoff)

## Progress and assets

The captain’s log is local to the visitor’s browser. It remembers visited jobs, opened résumé entries, the last job, the selected field note and the objectives completed per project, variant and revision. Previously saved missions keep their credit. Completing two versions of one project earns one campaign credit. Replay lets visitors repeat an assignment while keeping the completed log.

The four distant landscapes and two close material maps are compressed WebP assets in [starship/worlds](../starship/worlds). The ship, bridge, terrain, equipment, map, weather and camera paths are generated or rendered in the browser. The panoramic feed is requested for the selected world. Its 3D equipment and close materials are created on landing and released on departure. The text mission and project links also work without WebGL.

Run `node starship/check.mjs` to validate the catalog. When distributing a standalone copy after editing the job or mission data, run `node starship/check.mjs --sync-offline` to refresh its embedded records. Include the `starship/worlds` directory beside the page for the photographic landscapes.
