# Architecture

The game uses TypeScript, Three.js and Vite. See the [setup guide](../README.md) for dependencies.

## Where code belongs

- apps/ connects scenes, controls and the camera.
- engine/ contains shared rendering and simulation code. materials/ defines surface effects.
- components/<category>/<slug>/ holds a reusable object. Give it a small public API and document its units and preview.
- world/kowloon/ places objects. Register each new object in [pending.md](textures/pending.md) in the same commit, including placeholders.
- game/stories/ owns fictional events. Keep story rules separate from rendering, reusable bodies and animation.

## Location data

Keep dimensions, doors and fixtures in each place's plan.ts. Rendering and movement read the same data. Connect routes in world/kowloon/navigation.ts. Keep a building's floors and roof together. Use sibling folders for separate buildings.

Use metres. Keep measurements and dated sources beside the plan. Never use generated images as historical evidence.

## Joining surfaces

Give each surface one owner. Derive adjacent edges from the same plan coordinates. End the paving and its reflection at the same seam. Never stack faces to hide gaps. Run npm run check:seams after geometry changes (requires Chrome). Development builds check exposed faces of axis-aligned boxes at least 0.5 m along one axis, including thin slab edges. The check samples visibility and can miss small patches. Inspect curves, rotated props and decals in motion.

## Evidence before placement

Check original sources before fixing a room to an address. Keep uncertain studies relocatable. Record which details are observed, which are estimates and which belong only to the game. Use the same measurements for visible features and collision. Verify entries and working space from the resident's point of view.

## Vertical references

Compare stairs, adjoining levels, roof access and setbacks against the [1997 Grand Panorama](https://ci.nii.ac.jp/ncid/BA31503837) and [section detail](https://i.redd.it/2lqlnngndgad1.jpeg). It shows stacked stair cores and stepped roofs. Keep levels local to each building. Check addresses against plans and heights against measured sections before claiming a match.
