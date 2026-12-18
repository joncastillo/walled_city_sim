# Code architecture

The game uses TypeScript and Three.js. Vite builds the browser app.

## Modules

- `apps/` connects scenes, controls and the camera.
- `engine/` provides shared rendering and simulation code.
- `materials/` defines surface effects.
- `components/<category>/<slug>/` contains a reusable object and its public API.
- `world/kowloon/` assembles objects into places. Each building groups its floors and roof in one folder.
- `game/stories/` defines fictional events separately from rendering, character models and animation.

## Location data

A place's `plan.ts` defines dimensions, doors and fixtures. Rendering and collision use the same measurements. `world/kowloon/navigation.ts` connects routes between places.
