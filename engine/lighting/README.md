# Diffuse probes

Create a diffuseGrid with the atlas URL, XYZ sample counts, first point in metres and spacing in metres. Apply it to a group before rendering. Use separate material instances for separate grids. The texture holds XZ sheets across Y layers, stacked by +X, -X, +Y, -Y, +Z, -Z. Toggle bounceAmount.value between 0 and 1.

Keep scene dimensions and light sources in the world folder. Preview via npm run dev at /?start=bounce and press G.
