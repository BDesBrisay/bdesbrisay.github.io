# bdesbrisay.github.io

The source of truth for what this product is, how it's built and how to run it. Read it before changing the code. When a change makes any part of it wrong, fix that part in the same change. The Behavior section at the end is generated from the flows in `flows/`, so it's always what the end-to-end tests prove.

## What it is

Bryce DesBrisay's personal site at https://bdesbrisay.github.io. The home page is an interactive particle resume: a hero with his photo, name, tagline and links, then a scroll-through timeline of past jobs. `/projects/` is the Vibe Projects showcase of side projects. Many subfolders are standalone mini-sites and experiments (andor-collection, gallery, spanish, tracker, starship, and more). It's for recruiters, collaborators and anyone curious about Bryce's work.

## Direction

Stay fast, static and personal. A good change makes the work easier to find or the page more polished without adding a build step or a backend. It should never become a generic template or slow to load.

## Users and roles

Visitors only. No accounts.

## Architecture

Plain static files on GitHub Pages (Jekyll with `_config.yml`; repo-only files are listed under `exclude`). `index.html` holds the page, styles and particle canvas script inline; content comes from `PROFILE.js` and `PROJECTS.js`. `projects/` is a separate static page. Pushing to `master` deploys.

## Run it locally

`npm run start` starts the app at http://127.0.0.1:8081. `npx builtwright run` starts it too, when it isn't already running.

Nothing else. `npm test` runs the Python preview-server tests in `tests/`.

## Conventions

No build step and no framework. Edit content in `PROFILE.js` / `PROJECTS.js`, not in the markup. Subfolder mini-sites are self-contained.

<!-- builtwright:behavior:start -->

## Behavior

_Generated from the flows by `builtwright check`. Edit the flows, not this section._

```
home  Open the resume
projects  Browse vibe projects
```

### `home`: Open the resume

A visitor lands on the home page and sees who Bryce is, his links and the work timeline.

- the page renders in standards mode, not quirks mode
- the hero shows the name and tagline
- no stray text sits before the page content
- the work timeline lists past jobs
- no placeholder copy is visible in the timeline
- the Vibe Projects link goes to the projects page
- no script errors on load

### `projects`: Browse vibe projects

From the home page a visitor opens the Vibe Projects showcase.

- the projects page opens and has a heading

<!-- builtwright:behavior:end -->
