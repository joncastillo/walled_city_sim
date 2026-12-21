# Baked light

## Diffuse probes
Create a diffuseGrid with the atlas URL, XYZ sample counts, first point in metres and spacing in metres. Apply it to a group before rendering. Use separate material instances for separate grids. The texture holds XZ sheets across Y layers, stacked by +X, -X, +Y, -Y, +Z, -Z.
Keep scene dimensions and light sources in the world folder. Preview via npm run dev at /?start=bounce.

## Surface light
Bake shadows and bounce onto a room's boxes. Add bake-scene.ts beside the room, exporting bakeScene() with the room, map size, lamp strength and sky color. The [lighting workflow](../../docs-project/textures/lighting.md) covers final layout, review and invalidation. npm run build checks all registered rooms before packaging. A cold cache needs Chrome. Changed bakes need Blender, Python, NumPy and Pillow. Use BLENDER_PATH for a custom executable. An unchanged scene skips Blender. For one room run:

    node tools-project/bake-surfaces.mjs <room folder> <path to blender>

This writes surface-light.webp and surface-light.json. Load them and call applySurfaceBake after finishes and before batching. Set userData.liveLight on parts lit from elsewhere. Rebake after moving or resizing boxes; a changed layout logs a warning and falls back to live light. Compare with ?bake=off.
