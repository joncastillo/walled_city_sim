# Architecture

- Use TypeScript, Three.js and Vite. Run npm run dev for previews and npm run build for type checking and bundling. Blender and GLB assets are optional.
- apps/ wires scenes together. engine/ holds shared runtime helpers. materials/ owns surface effects.
- components/<category>/<name>/ owns one reusable object, defaults and behaviour. Provide a small public entry and standalone preview. Document inputs, units and preview command nearby.
- world/<district>/<street>/<place>/ owns layout, object placement and historical evidence. Use metres. Cite dated maps and original photographs. Never use AI-generated photos as references. Separate evidence, inference and fiction. Allow dramatic lighting, textures and dressing.
- Keep simulation rules independent of rendering. Put fictional events in game/stories/<story>/. Keep resident profiles separate from reusable bodies and animation.

## Joining surfaces

Give each surface one owner. Derive adjacent edges from the same plan coordinates. End the paving and its reflection at the same seam. Never stack faces to hide gaps. In development, checkSeams warns about overlapping large axis-aligned walls and slabs before batching. Inspect turns from both directions for smaller details.
