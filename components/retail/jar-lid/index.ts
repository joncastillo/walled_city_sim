import * as T from 'three'
import { aged } from '../../../materials/oxidation'

// A pressed tin screw lid for a sweet jar: a knurled skirt, a rolled edge and a stepped top.
// Origin at the underside, so it sits on the mouth of the glass.
export function jarLid(radius: number, height = .037, paint: string | T.Material = '#b3261f') {
  const profile = [[radius * .97, 0], [radius * 1.03, .002], [radius * 1.02, .006], [radius, .009], [radius, height - .006],
    [radius * .97, height - .001], [radius * .93, height], [radius * .86, height - .004], [radius * .8, height - .002],
    [radius * .4, height + .002], [0, height + .003]]
  const geometry = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 96)
  const at = geometry.attributes.position, uv = geometry.attributes.uv
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), r = Math.hypot(x, z)
    // Flutes round the skirt give the fingers a grip.
    if (y > .008 && y < height - .005 && r > radius * .99) {
      const k = 1 + .022 * Math.max(-.4, Math.sin(Math.atan2(z, x) * 32))
      at.setXYZ(i, x * k, y, z * k)
    }
    uv.setXY(i, uv.getX(i) * radius * 9, (y + r) * 3)
  }
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, typeof paint === 'string' ? aged(paint) : paint)
}
