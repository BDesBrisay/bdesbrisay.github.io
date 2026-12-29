# Space Fountain Simulator

A true-scale 3D simulator of a tower held up by a moving stream of steel pellets. It covers three sizes:

- **Bench rig, 3 m.** A proof of concept you can build. The Parts tab gives a parts list and build order.
- **Pilot, 1 km.** The full physics at a size where tests are thinkable.
- **Full size, 100 km.** One scene unit is one metre, from the base to the edge of space.

```bash
npm install
npm run dev        # development server
npm run test:run   # physics tests
npm run build      # type check and production build in dist/
```

## Layout

- `src/core`: physics, no browser code. `fountain.ts` is the main model.
- `src/render`: Three.js worlds, sky, pellets and camera.
- `src/ui`: panels, charts and formatting.
- `src/tests`: checks against published values, limits and conservation laws.

See [docs/physics.md](docs/physics.md) for the model and its limits, and [docs/user-guide.md](docs/user-guide.md) for controls.
