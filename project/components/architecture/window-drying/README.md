# Window drying frames

Use `windowRack(frame, cloth, mount, fine)` with a metal batch and a
double-sided cloth batch. `mount.at` is the wall point in metres in X and Z.
`out` is its outward unit normal. `y` is the pole height. The width, projection
depth and maximum drop are in metres. A stable seed sets garment variation.
The two kinds are `pole` and `rack`.

See the [photo study](../../../docs/research/hong-kong-period.md#drying-clothes-outside-windows).
The persistent map registers these fittings through `window_drying.py`.
To preview, open the persistent map and look along the third and fourth
floors of Yi Hok from the lane. Check the outside and the view from the
sill. Run `node project/tools/city/check-objects.mjs` at the checkout root
to check the batches at both detail levels.
