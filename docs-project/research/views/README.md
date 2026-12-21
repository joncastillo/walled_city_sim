# Repeat a detail view

Use the [review viewer](../../../tools-project/visual-review/cutouts.html) locally.
Compare one feature at a time. A matching camera between game builds
does not establish the location of a historical photo.

The north block captures use Chrome, High, daylight and 1100 x 864 pixels.
Load `?preview=block&view=road&textures=high&debug=1`. Use the camera
from `window.__kw`. Clear its view offset, set the position and look at
the target below. Set the vertical field of view in degrees and update
the projection matrix before capturing.

| View | Position (x, y, z) | Target (x, y, z) | FOV |
| --- | --- | --- | --- |
| roof | 25, 52, -28 | -4, 22, 15 | 60 |
| front | 11, 9, -12 | -8, 11, 1 | 61 |
| gate | -0.90736, 1.46, 9.63674 | -2.27672, 1.06, 9.10829 | 70 |
| inner | 1.77095, 1.55, 21 | 2.27488, 1.47, 25 | 72 |
| service | -0.21939, 1.55, 8 | 0.60329, 1.48, 15 | 65 |
| estateLow | -10, 1.5, -8 | 0, 4, -38 | 64 |
| rim | -3, 2, -12 | -7, 3, 1 | 63 |
| corner | 12, 8, -17 | 5, 8, 1 | 67 |
| estate | 3, 1.65, -9 | -3, 19, -38 | 47 |
| pipes | -0.19986, 1.4, 10 | 0.27286, 3.6, 12 | 76 |
| lane | 0.48484, 1.55, 13 | 0.89826, 1.55, 17 | 72 |
| shop | -2.5, 1.5, -1.6 | -11, 1.8, 0.1 | 68 |
| cages | -7, 2, -12 | -8, 10, 1 | 53 |
| clinic | 1.61842, 1.6, 26.56568 | -1.07845, 1.13, 26.69565 | 73 |
| traffic | 3, 3.5, -13 | -16, 4, 0 | 62 |
| side | -1, 1.55, -6 | -18, 4, 0 | 65 |
| kerb | 0.48484, 1, 13 | 0.67456, 0, 14 | 65 |
| detail | -3.2, 4.2, -1.65 | -6.1, 4.5, -0.6 | 48 |

For `day`, use the road camera in `photo-signs.ts`. Stand at (4, 1.7, -3.2),
look at (-46, 1.7, -3.2), set the field of view to twice the arctangent
of 1304/1600 in degrees, and use `setViewOffset(1942, 2608, 0, 0, 1920, 1508)`.

- `before-` shows the original sign pass at a2482a7.
- `lit-` shows the clinic and estate before their rebuilds, with the
  sign changes in 2f44669.
- `current-` is the captured work branch at 703c7a6. Keep those files
  unchanged when adding a newer build. The name `estateLow` refers to
  camera height. It still uses High quality.
- `water`, `toilet` and `washroom` are older releases f5a34b0, b771fd5
  and d98eeaa at the water, streetWC and washroom starts. Their quality
  settings are unknown. Compare fixtures only.
