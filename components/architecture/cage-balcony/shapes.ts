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

// A cat curled asleep, head toward +X, resting on y = 0. Sized in metres. Vertex shades give tabby bars.
export function sleepingCat(low: boolean) {
  const round = (rx: number, ry: number, rz: number, x: number, y: number, z: number, bars = 0) => {
    const g = new T.SphereGeometry(1, low ? 10 : 20, low ? 7 : 14)
    g.scale(rx, ry, rz)
    g.translate(x, y, z)
    return shade(g, p => bars && Math.sin(p.x * bars) > .45 && p.y > y ? .55 : p.y < y - ry * .5 ? 1.25 : 1)
  }
  const ear = (z: number) => {
    const g = new T.ConeGeometry(.026, .05, 4)
    g.rotateZ(-.15)
    g.translate(.145, .165, z)
    return shade(g, () => .8)
  }
  const tail = new T.TubeGeometry(new T.CatmullRomCurve3([[-.14, .05, -.02], [-.17, .03, -.09], [-.07, .02, -.125], [.04, .018, -.12], [.1, .02, -.095]].map(p => new T.Vector3(...p))), low ? 8 : 20, .02, low ? 5 : 8)
  const eyes = [-.03, .03].map(z => {
    const g = new T.BoxGeometry(.008, .006, .022)
    g.translate(.226, .112, z - .03)
    return shade(g, () => .12)
  })
  return mergeGeometries([
    round(.155, .085, .095, -.02, .083, 0, 85), round(.085, .08, .092, -.09, .082, -.005, 85),
    round(.066, .058, .064, .165, .105, -.03), round(.028, .022, .032, .218, .088, -.03),
    round(.055, .024, .026, .12, .022, -.07), round(.02, .02, .022, .258, .09, -.03),
    ear(-.068), ear(.005), shade(tail, p => Math.sin(p.x * 120) > .5 ? .55 : 1), ...eyes,
  ])!
}

function shade(g: T.BufferGeometry, value: (p: T.Vector3) => number) {
  const at = g.attributes.position, color = new Float32Array(at.count * 3), p = new T.Vector3()
  for (let i = 0; i < at.count; i++) color.fill(value(p.fromBufferAttribute(at, i)), i * 3, i * 3 + 3)
  g.setAttribute('color', new T.BufferAttribute(color, 3))
  return g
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
