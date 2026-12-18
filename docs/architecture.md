# Architecture

Create reusable objects in `components/<category>/<slug>/` and place instances in the appropriate `world/kowloon/` module. Add every new object to the [texture queue](textures/pending.md) in the same commit, even when the first material is a placeholder. Follow the [shared refinement instructions](textures/common.md).

- Use TypeScript, Three.js and Vite. See [texture quality](texture-quality.md) for the Python and Pillow build dependency. Run npm run dev for previews and npm run build for type checking and bundling. Blender and GLB assets are optional.
- apps/ wires scenes together. engine/ holds shared runtime helpers. materials/ owns surface effects.
- components/<category>/<name>/ owns one reusable object, defaults and behaviour. Provide a small public entry and standalone preview. Document inputs, units and preview command nearby.
- world/<district>/<street>/<place>/ owns layout, object placement and historical evidence. Use metres. Cite dated maps and original photographs. Never use AI-generated photos as references. Separate evidence, inference and fiction. Allow dramatic lighting, textures and dressing.
- Keep simulation rules independent of rendering. Put fictional events in game/stories/<story>/. Keep resident profiles separate from reusable bodies and animation.

## Location data

Keep dimensions, doors and fixtures in each place's plan.ts. Rendering and movement read the same data. Connect routes in world/kowloon/navigation.ts. Keep a building's floors and roof together. Use sibling folders for separate buildings. Agent names never determine paths.

Use plain TypeScript data for hand-built plans. Keep source measurements and provenance beside them. Introduce external files for imported survey data or editor exports when available.

## Joining surfaces

Give each surface one owner. Derive adjacent edges from the same plan coordinates. End the paving and its reflection at the same seam. Never stack faces to hide gaps. Run npm run check:seams after geometry changes (requires Chrome). Development builds check exposed faces of axis-aligned boxes at least 0.5 m along one axis, including thin slab edges. The check samples visibility and can miss small patches. Inspect curves, rotated props and decals in motion.

## Evidence before placement

Check original sources before fixing a room to an address. Keep uncertain studies relocatable. Record which details are observed, which are estimates and which belong only to the game. Use the same measurements for visible features and collision. Verify entries and working space from the resident's point of view.

## Vertical references

Compare stairs, adjoining levels, roof access and setbacks against the [1997 Grand Panorama](https://ci.nii.ac.jp/ncid/BA31503837) and [section detail](https://i.redd.it/2lqlnngndgad1.jpeg). It shows stacked stair cores and stepped roofs. Keep levels local to each building. Check addresses against plans and heights against measured sections before claiming a match.
