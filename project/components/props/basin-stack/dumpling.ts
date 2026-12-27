// A folded dumpling, sitting on its belly: a plump half moon .076 long with its pinched edge ruffled along the top.
import * as T from 'three'

export function dumplingShape() {
  const shape = new T.SphereGeometry(1, 28, 16), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), up = Math.max(0, y), end = x * x
    // The ends draw out and curl round towards the front; the top narrows to a thin frilled seam.
    const seam = up ** 3
    const frill = Math.sin(x * 17) * seam
    at.setXYZ(i,
      x * .033,
      Math.max(y, -.45) * .019 * (1 - .35 * end) + seam * .008 * (1 - end) + Math.abs(frill) * .002,
      z * .02 * (1 - .82 * seam) * (1 - .55 * end) + frill * .0042 + end * .012 - .004)
  }
  // Rest it on y 0.
  shape.translate(0, .0086, 0)
  shape.scale(1.15, 1.15, 1.15)
  shape.computeVertexNormals()
  return shape
}
