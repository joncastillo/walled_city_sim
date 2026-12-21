# Kowloon architecture

The game uses TypeScript and Three.js. Vite builds the browser app.

## Modules

- `apps/` handles shared browser input, object picking and viewport sizing.
- `apps-project/main.ts` starts Kowloon. The same folder holds exploration,
  weather, narration interactions, location photos and the game's interface.
- `progress/` is a separate page in the base Vite build. The game menu
  links to it. `report.js` connects the public ledger and score data to
  the views. `scoring.js` groups generations by ID. See the
  [progress guide](progress/README.md#update-the-progress-page).
- `engine/` provides shared rendering and simulation code.
- `engine-project/` holds Kowloon's lighting settings, painted model wraps
  and performance reporting. `tools-project/` holds its builds, captures,
  asset recipes and publishing commands. Reusable tools live in `tools/`.
- `materials/` defines surface effects.
- `components/<category>/<slug>/` contains a reusable object and its public API.
- `world/kowloon/` assembles objects into places. Each building groups its floors and roof in one folder.
- `game/documentary/` holds the narration: one narrator, a comment for each kind of thing. There is no story or mission.

## One plan per playable building

Use the building plan for the footprint, floor heights, stairs and roof.
A window or doorway is one opening shared by both faces of the wall.
Use the same dimensions for movement. Keep scenery outside playable lots.
Run `npm run check:seams` to check Kwong Wing slabs, windows and access.

## Repeated objects

Keep one entry point per object family in `components/<category>/<slug>/index.ts`.
For example, [TVs](../components/household/crt/), [air conditioners](../components/household/window-aircon/)
and [utensil rails](../components/household/utensil-rail/) live under `components/household/`.
Keep distinct shape generators and cached finishes together in the family folder.
`world/kowloon/condition.ts` picks wear by location. Each generator applies it
and tags intentional damage using `materials/condition.ts`.

The room or street in `world/kowloon/` owns the placement, clearance and seed.
Use a stable room and slot so a reload or a change in drawing order keeps the same variant.
Save the generator and its inputs in Git. Keep review captures in `.local/`.

## Ownership tree

`node tools-project/hierarchy.mjs SCENE` prints Mei's building as apartments, rooms, walls and parts, read from the layout code. Load it with `scene.py hierarchy load SCENE -` after layout changes. An attic belongs to the home that climbs into it.

`node tools-project/harvest.mjs SCENE URL` adds everything else the game draws, under `global > project > scene > area`. Give it a local dev server; it reads the scene with mesh merging off. Load its output the same way, for `lane-20261220` and `north-block`, then list everything with `scene.py hierarchy tree global`.

## Measure performance

Add `?stats` to the game address. A box shows the seconds each load step took, frame rate, worst frame, draw calls, triangles, and texture and script memory. Tools can read the same numbers from `kowloonStats`. The code is in `engine-project/perf.ts`.

Measure before and after any optimisation, on the tier it targets. Texture memory is an estimate of decoded size, not file size.

## Directional performance

Open ?start=noodles&stats&sweep and leave controls alone. The camera
checks eight headings on the usual boom. Read the slowest heading and
p95 on screen or window.kowloonSweep for each view. Repeat at arrival
and road. Use a separate run without sweep for route measurements.
After building, run `node tools-project/check-shop-turn.mjs --safe` to
check a complete phone turn. Omit `--safe` to check normal Low. Set
WEBKIT_PATH to the Playwright WebKit launcher or CHROMIUM_PATH to Chromium.

## Phone recovery

Use `?safe=1` for a lighter launch or `?start=noodles&safe=1` at the workshop.
Recovery keeps base colors and baked lighting but simplifies surface
detail and loads character files in sequence. Phone views use up to
1.25 pixels per CSS pixel, capped at 560000 pixels total.
Recovery draws up to 96 new meshes per frame. Small details may appear
after walls on the first turn. The sweep waits for each view to finish.
Use normal quality for final visual reviews.

With session storage, an interrupted Low launch selects lighter graphics
on the next load. A second interruption waits for a tap. Test cold launch,
turning and walking on a physical phone. Record device, OS, last loading
message and any reload. Keep recovery results separate from normal Low.

## Location data

A place's `plan.ts` defines dimensions, doors and fixtures. Rendering and collision use the same measurements. `world/kowloon/navigation.ts` connects routes between places.

## Study captures

[study.py](../tools-project/realism/study.py) stores matched cameras in
SQLite and batches uncached views through [study.mjs](../tools-project/realism/study.mjs).
The development-only study mode in apps-project/main.ts draws the scene
on demand through the game lens. See [capture instructions](../docs/CAPTURE_how_to_run.txt).
Use the regular game for animated subjects and integration tests.
