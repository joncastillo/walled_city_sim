import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// A knotted plastic shopping bag sagging under its load, in the box -0.6..0.6 that the balconies scale.
export function hungBag(low: boolean) {
  const profile = [[0, -.58], [.34, -.6], [.55, -.48], [.6, -.28], [.51, -.05], [.32, .13], [.13, .23], [.06, .3], [.09, .36], [.17, .45]]
  const sack = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), low ? 9 : 20)
  const at = sack.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), a = Math.atan2(z, x)
    // Folds run up into the knot and the load makes corners low down.
    const fold = 1 + .13 * Math.sin(a * 5 + y * 4) * T.MathUtils.smoothstep(y, -.5, .25) + .09 * Math.sin(a * 3 + 1 - y * 11)
    at.setXYZ(i, x * fold, y + .035 * Math.sin(a * 4) * (y < -.3 ? 1 : 0), z * fold)
  }
  sack.computeVertexNormals()
  // Two handles tied over the line.
  const handles = [-1, 1].map(side => {
    const loop = new T.TorusGeometry(.15, .028, 4, low ? 6 : 12)
    loop.scale(.7, 1.15, 1)
    loop.rotateZ(-side * .55)
    loop.translate(side * .11, .54, 0)
    return loop
  })
  return mergeGeometries([sack, ...handles])!
}

// A ragged lump of broken render or brick in a unit box, its front face pitted and uneven.
export function brokenEdge(low: boolean) {
  const points = [[-.5, -.18], [-.34, -.46], [-.08, -.34], [.19, -.5], [.46, -.27], [.36, -.02], [.5, .24], [.24, .5], [.03, .31], [-.27, .47], [-.44, .2]]
  const g = new T.ExtrudeGeometry(new T.Shape(points.map(([x, y]) => new T.Vector2(x, y))),
    { depth: .8, bevelEnabled: !low, bevelSize: .025, bevelThickness: .15, bevelSegments: 1 })
  g.translate(0, 0, -.4)
  const at = g.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i)
    at.setZ(i, at.getZ(i) * (1 + .25 * Math.sin(x * 19 + y * 7) * Math.sin(y * 23)))
  }
  g.computeVertexNormals()
  return g
}
