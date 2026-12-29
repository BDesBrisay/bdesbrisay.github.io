# bdesbrisay.github.io

The source of truth for what this product is, how it's built and how to run it. Read it before changing the code. When a change makes any part of it wrong, fix that part in the same change. The Behavior section at the end is generated from the flows in `flows/`, so it's always what the end-to-end tests prove.

## What it is

Bryce DesBrisay's personal site at https://bdesbrisay.github.io. The homepage is the interactive Starship résumé. The particle résumé and its scroll-through work timeline are available at `/particles.html`. `/projects/` is the Vibe Projects showcase of side projects. Many subfolders are standalone mini-sites and experiments (andor-collection, gallery, spanish, tracker, starship, and more). `/lifting/` is Plate a Day, Bryce's own lifting log and daily-movement streak ([README](lifting/README.md)). The 2020 page it replaced is in `/legacy/lifting/`. It's for recruiters, collaborators and anyone curious about Bryce's work.

## Direction

Stay fast, static and personal. A good change makes the work easier to find or the page more polished without adding a build step or a backend. It should never become a generic template or slow to load.

## Users and roles

Visitors only. No accounts.

## Architecture

Plain static files on GitHub Pages (Jekyll with `_config.yml`; repo-only files are listed under `exclude`). `index.html` holds the Starship résumé and reads project entries from `PROJECTS.js` and field notes from `starship/missions.json`. The old `/starship.html` URL redirects to the homepage with its query and fragment intact. `particles.html` holds the particle résumé and its canvas script inline. `projects/` is a separate static page. Its star chart derives routes from project tags and founder roles. The full résumé scrolls on the main viewer alongside the planet. The Asteria LCARS helm and ground missions share a chronological Jobs log with Homeworld, all twelve projects and separate visit and completion marks. Homeworld opens in Ship view (`#ship`) above Earth. The lower-right **Enter the bridge** button opens the Homeworld console (`#orbit=bio`) with the same bio, links, Jobs log and course. It changes to **Next planet / Fulcrum** on the default course. Both views show a single bio paragraph with year counts based on 2011 and 2016. The bridge lets visitors swivel to see the command seats and tactical rail, then face forward without losing their place in an entry. See [the tour guide](docs/starship-landing-party.md) for authoring and offline snapshots. `lifting/` is an offline web app that keeps its log in the visitor's browser, and `lifting/ios/` wraps it in an iPhone app that reads Apple Health. Pushing to `master` deploys.

## Run it locally

`npm run start` starts the app at http://127.0.0.1:8081. `npx builtwright run` starts it too, when it isn't already running.

Nothing else. `npm test` runs the Python preview-server tests in `tests/`. `node --test lifting/tests.mjs` tests the lifting app's rules.

## Conventions

No build step and no framework. Edit content in `PROFILE.js` / `PROJECTS.js`, not in the markup. Subfolder mini-sites are self-contained.

<!-- builtwright:behavior:start -->

## Behavior

_Generated from the flows by `builtwright check`. Edit the flows, not this section._

```
home  Open the Starship homepage
lifting  Open the lifting app
├─ any-activity  Keep the streak with any activity
├─ ask-claude  Let Claude read a messy note
├─ legacy  Visit the original lifting page
├─ offline  Lift with no signal
├─ say-it  Log a workout in one sentence
├─ stats-and-plan  Race 2020 and change the plan
├─ tap-sets  Lift with one button
└─ watch  Bring in Watch workouts for free
particles  Open the particle résumé
projects  Browse vibe projects
resume-portrait  See the smiling portrait across the résumés
starship  Explore the résumé by project
starship-exterior  Visit Homeworld from outside the ship
starship-flight  Bank toward a field note
starship-helm  Collect visits in the Jobs log
starship-jobs  Play a job on each world
starship-phone  Browse a short route on a phone
starship-wash  Wash Pip’s car for Soapely
```

### `home`: Open the Starship homepage

The site opens on Homeworld, and older Starship bookmarks still open the same entries.

- the homepage opens Starship in Ship view
- older Starship links keep their destination and query parameters

### `lifting`: Open the lifting app

The first visit asks for days, lifts, sets and reps on one screen that is already filled in. One tap opens Monday's squat and bench.

- the first screen is already filled in
- one tap later, Monday's squat is ready with a weight on the bar
- the button for the first set is on screen without scrolling
- nothing runs off the side of a phone

### `lifting/any-activity`: Keep the streak with any activity

A basketball game counts as much as a lift. A mistake can be undone, and a missed day ends a short streak.

_Starts from `lifting`._

- a game of basketball starts the streak
- undo takes it back off
- the next morning the streak holds and waits for that day
- a missed day resets a streak that has not earned a spotter

### `lifting/ask-claude`: Let Claude read a messy note

With an API key saved, a note the phone cannot fully read goes to Claude. If Claude cannot be reached, the phone's own reading is shown. The API is stubbed here.

_Starts from `lifting`._

- Claude's reading counts the missed rep
- when Claude is down the phone's reading is shown with a warning

### `lifting/legacy`: Visit the original lifting page

The 2020 page still opens from Setup, at its new address.

_Starts from `lifting`._

- the 2020 chart page opens

### `lifting/offline`: Lift with no signal

After one visit the app opens and logs without a connection, for gyms with no signal.

_Starts from `lifting`._

- the app opens offline and logs a walk

### `lifting/say-it`: Log a workout in one sentence

A spoken-style note turns into sets and a walk while it is being said, and one tap logs it. Anything can be fixed by hand.

_Starts from `lifting`._

- the sheet shows what it heard before anything is saved
- one tap loads today's plate and logs it all
- the log is still there after a reload
- a fixed note lands on the right day

### `lifting/stats-and-plan`: Race 2020 and change the plan

Stats set today's squat beside the 2020 chart. Sets and reps change for every lift at once, a new lift goes into Monday, and another day's workout can be done today.

_Starts from `lifting`._

- stats say how far today's squat is from the 2020 best of 255
- the new lift and the new reps are in Monday's workout
- Wednesday's workout can be done on a Monday

### `lifting/tap-sets`: Lift with one button

Set the weight, then press the same button for every set. Later days work out their own weights from Monday's reps.

_Starts from `lifting`._

- the app says which plates go on each side
- the squat folds away and bench is next
- the last set brings up the summary, with the corrected rep counted
- Wednesday is light, at 75 percent
- Friday goes up five pounds because Monday's reps were all made

### `lifting/watch`: Bring in Watch workouts for free

Workouts copied by a shortcut are pasted in from Setup. They join the streak once, however often they are pasted.

_Starts from `lifting`._

- a walk and a game make a two day streak
- pasting them again adds nothing

### `particles`: Open the particle résumé

A visitor opens the particle résumé and sees who Bryce is, his links and the work timeline.

- the page renders in standards mode, not quirks mode
- the hero shows the name and tagline
- no stray text sits before the page content
- the work timeline lists past jobs
- no placeholder copy is visible in the timeline
- the Vibe Projects link goes to the projects page
- no script errors on load

### `projects`: Browse vibe projects

From the particle résumé a visitor opens the Vibe Projects showcase.

- the projects page opens and has a heading

### `resume-portrait`: See the smiling portrait across the résumés

All seven résumé layouts show the smiling photo. The alternate is available as a separate image file.

- the particle résumé displays the smiling portrait without a switch
- the alternate portrait is available as an image file
- Starship displays the smiling portrait in Ship view and on the bridge
- Planet Bryce displays the smiling portrait on its title screen
- the printable résumé and older layouts display the smiling portrait

### `starship`: Explore the résumé by project

A visitor uses the star chart to find mobile work, reads a project immediately and follows the same route through the bridge and landing site.

_Slow._

- Homeworld opens in Ship view with the bio, links, jobs and star chart
- boarding offers the next planet and leaves Ship view in the header
- the mobile route contains the four projects with mobile experience
- Ready.net previews the subscriber portal and opens a shareable chart selection
- the bridge opens at the second mobile project with the full résumé available
- the tower is ready while the reader is still on the bridge
- beaming down starts at ground level and releases the prepared scene
- the climb stops at the mast and requires a separate installation
- the dish starts the family call with direct access to the next mobile project
- dismissing another course keeps the chosen field note and the original route
- a link to a specific field note restores that story on the bridge
- the next matching project stays selected after reload

### `starship-exterior`: Visit Homeworld from outside the ship

Swivel from the forward console to the command seats, return to the ship, board again to visit the next planet and revisit a job from the same log on a phone.

_Slow._

- Homeworld shows the short bio in one paragraph
- the ship insignia is visible in the header
- Enter the bridge is the bottom-right action outside the scrolling bio
- dragging turns the chair and Face forward restores the reading position
- Ship view keeps the badge, Homeworld bio, links, log and chart
- boarding stops at Homeworld until Next planet starts the flight
- both experience counts advance with the calendar on mobile
- a phone can resume the last job or board the bridge at Homeworld
- closing a shared chart restores the open view or gives a new visitor the selected course

### `starship-flight`: Bank toward a field note

Watch the ship take off, bank toward a story, enter orbit and beam down to an event board, then ride the transporter back to the same story.

_Slow._

- the shared link selects Ready.net and offers a flight
- warp produces a bright central point and keeps reading available without inactive controls
- banking right selects Developer tools in warp
- the selected story and the full résumé open together on the bridge
- the ship approaches the new project before the route controls return
- the horizon gives way to the bridge before the viewer lights up
- tapping the left signal opens the mobile release story at Appearix
- the beam clears in under a second and leaves the mission usable
- beaming back restores the selected story and working navigation
- Next planet beams the crew up before starting the next flight

### `starship-helm`: Collect visits in the Jobs log

Use the same Jobs log from orbit and on the ground, read each project and revisit Homeworld.

_Slow._

- each of the twelve project entries opens with its logo and one mission button
- the complete Ready entry scrolls while the away action stays put
- the small phone has a solid rounded task rail and one combined departure button
- the same log can take the crew straight from a mission to the bio

### `starship-jobs`: Play a job on each world

Play the campaign in order, trade a share, skip a shift and continue from the planet to the next project.

_Slow._

- correct the diner report, find the clause and show the owner
- the executed prices determine the profit on one simulated share
- walk under the bridge, frame the crack and save the photo offline
- reversing partway down and leaving gets a specific reaction
- correct a misdial and connect the requested line
- launch is separate and available only once all three tasks are done
- opening the wash directly from the launch ending accepts a first spray
- the poster becomes an in-game calendar invite with one more attendee
- find the objects in any order, with an optional hint, for a demo token
- a voter can revise the mark until submission and change the outcome
- flipping and matching each pass catches the fake
- cite the right textbook to finish the tour

### `starship-phone`: Browse a short route on a phone

A reader on a narrow screen chooses founder experience, visits the last project and returns to the complete tour.

- the founder chart keeps both the first and last ventures in reach
- Harvix finishes the five-project founder route
- the closing screen credits only the founder project opened
- revisiting the résumé starts at the bio with the entire Jobs log

### `starship-wash`: Wash Pip’s car for Soapely

One guided wash has a tip for finishing and two reactions for leaving. Restart, view the project, or go straight to the next stop.

- the car wash opens immediately with one objective and an exit
- leaving a dirty car earns a complaint and no tip
- the optional project button opens the résumé without marking the wash complete
- spraying clean paint twice gives no extra credit
- leaving halfway gets a different reaction
- two passes on a phone-sized screen reveal the blue car and a tip
- the project button keeps the original résumé and the earned replay after finishing

<!-- builtwright:behavior:end -->
