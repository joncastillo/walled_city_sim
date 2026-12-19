# Code architecture

The game uses TypeScript and Three.js. Vite builds the browser app.

## Modules

- `apps/` connects scenes, controls and the camera.
- `progress/` is a separate page in the base Vite build. The game menu
  links to it. `report.js` connects the public ledger and score data to
  the views. `scoring.js` groups generations by ID. See the
  [progress guide](progress/README.md#update-the-progress-page).
- `engine/` provides shared rendering and simulation code.
- `materials/` defines surface effects.
- `components/<category>/<slug>/` contains a reusable object and its public API.
- `world/kowloon/` assembles objects into places. Each building groups its floors and roof in one folder.
- `game/stories/` defines fictional events separately from rendering, character models and animation.

## Location data

A place's `plan.ts` defines dimensions, doors and fixtures. Rendering and collision use the same measurements. `world/kowloon/navigation.ts` connects routes between places.
