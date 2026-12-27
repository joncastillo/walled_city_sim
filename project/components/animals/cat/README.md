# Cat

cat(coat, turn, sit) is a cat on a ledge at the origin, its head to +X, turned by turn radians. About 34 cm long.
It rests tucked up, or sits with its tail over the edge. Coats: 0 black, 1 tabby, 2 ginger. Each carries its own
contact shadow and short fur (fuzz.ts).

Sizes are estimated from the Grand Panorama section drawings (P61 to P66), which give no true scale. Run npm run dev
and open /?preview=cat.

## Kwong Wing shelf pair

The fourth argument to `cat(coat, turn, sit, own)` keeps the pictured tabby coats without a tint, as the 1/F
shelf pair does.
The local origin is on the shelf in metres. The shelf front is 80 mm from
the sitting cat's origin and 120 mm from the loaf's origin towards +Z.
Only the first cat's tail drops below the shelf.

The original drawing determines placement. These Wikimedia Commons photos
inform the anatomy only. No photographic pixels are used in the mesh or map.

- [Orange tabby](https://commons.wikimedia.org/wiki/File:Cat03.jpg) for
  ear rims, eye spacing, nose, forehead markings and whisker rows.
- [Tabby in snow](https://commons.wikimedia.org/wiki/File:Felis_catus-cat_on_snow.jpg)
  for tail rings, stripes on the flanks and the transition to the paws.
- [Cat poses](https://commons.wikimedia.org/wiki/File:Cat_poster_1.jpg)
  for seated chest and haunch proportions and the reclining silhouette.

For a fixed view in the loaded building, look from (-8.06, 4.09, -11.17)
toward (-8.88, 3.983, -11.16) at a vertical field of view of 40 degrees.
