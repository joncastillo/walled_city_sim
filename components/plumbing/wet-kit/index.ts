import * as T from 'three'
import { rod, paint, type XYZ } from '../../../engine/objects'
import { shopFinish } from '../../../materials/shop-finish'

// What a shared toilet and wash room has besides its pan: a small wall sink, a shower head, and a bucket with a
// scoop. Above the fifth floor the water did not reach reliably, so there is always a bucket kept full there.
export const rationedFrom = 6

const enamel = '#d9d6ca', brass = '#b59a5c', steel = '#8b8c84'
const bar = (g: T.Object3D, a: XYZ, b: XYZ, r: number, color: string, sides = 8) => rod(g, a, b, r, paint(color), sides)

// A basin on the wall whose face is at x, standing out towards 'out' (+1 or -1), with its tap and waste pipe.
export function wallBasin(g: T.Object3D, x: number, y: number, z: number, out: number, plumbed = false) {
  const at = x + out * (plumbed ? .14 : .13)
  bar(g, [at, y + .72, z], [at, y + .82, z], .14, enamel, 18)
  bar(g, [at, y + (plumbed ? .82 : .821), z], [at, y + .824, z], .11, '#8f9a98', 18)
  bar(g, [x + out * .02, y + 1.02, z], [x + out * .12, y + 1.02, z], .012, brass)
  bar(g, [x + out * .12, y + 1.02, z], [x + out * .12, y + .95, z], .012, brass)
  bar(g, [x + out * .02, y + 1.02, z], [x + out * .02, y + 1.5, z], .014, steel)
  bar(g, [at, y + .72, z], [x + out * .02, y + .4, z], .018, steel)
  if (plumbed) {
    bar(g, [x, y + 1.5, z], [x + out * .02, y + 1.5, z], .014, steel)
    bar(g, [x, y + .4, z], [x + out * .02, y + .4, z], .018, steel)
  }
}

export const galvanised = () => shopFinish('zinc', .45, .7, '#aaa596', .8)
const brassMetal = () => shopFinish('oldbrass', .38, .75)

// A bell shaped shower rose with a perforated face. It hangs below its joint at the origin.
export function showerRose() {
  const g = new T.Group()
  const bell = new T.Mesh(new T.LatheGeometry([[0, -.062], [.056, -.062], [.06, -.054], [.05, -.044], [.022, -.026], [.014, -.012], [.017, -.008], [.017, .004], [0, .006]]
    .map(([r, y]) => new T.Vector2(r, y)), 24), brassMetal())
  g.add(bell)
  const holes = paint('#1c1a16')
  for (let i = 1; i < 34; i++) {
    const a = i * 2.4, r = .0085 * Math.sqrt(i)
    const hole = new T.Mesh(new T.CircleGeometry(.0026, 6), holes)
    hole.rotation.x = Math.PI / 2
    hole.position.set(r * Math.cos(a), -.0625, r * Math.sin(a))
    g.add(hole)
  }
  return g
}

// A tap wheel on a short stem. The wheel faces +z and the stem runs back to the origin.
export function valveWheel(tint = '#8f3b2c') {
  const g = new T.Group(), painted = shopFinish('castiron', .5, .5, tint, .6)
  rod(g, [0, 0, 0], [0, 0, .045], .012, brassMetal(), 10)
  rod(g, [0, 0, .008], [0, 0, .024], .019, brassMetal(), 6)
  const rim = new T.Mesh(new T.TorusGeometry(.036, .0065, 8, 24), painted)
  rim.position.z = .048
  g.add(rim)
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3
    rod(g, [0, 0, .048], [Math.cos(a) * .036, Math.sin(a) * .036, .048], .0045, painted, 6)
  }
  rod(g, [0, 0, .044], [0, 0, .056], .01, brassMetal(), 10)
  return g
}

// A pipe up the wall at x with a shower rose on an arm.
export function shower(g: T.Object3D, x: number, y: number, z: number, out: number, plumbed = false) {
  const pipe = x + out * .025, zinc = galvanised()
  const run = (a: XYZ, b: XYZ, r: number) => rod(g, a, b, r, zinc, 12)
  if (plumbed) {
    run([x, y + .95, z], [pipe, y + .95, z], .014)
    run([x, y + 1.94, z], [pipe, y + 1.94, z], .018)
  }
  run([pipe, y + .95, z], [pipe, y + 2.02, z], .014)
  run([pipe, y + 2.02, z], [pipe + out * .2, y + 2.0, z], .012)
  // Union nuts at the foot and the bend, and two brackets to the wall.
  for (const h of [.96, 1.99]) run([pipe, y + h - .018, z], [pipe, y + h + .018, z], .02)
  for (const h of [1.3, 1.76]) {
    run([x, y + h, z], [pipe, y + h, z], .009)
    run([pipe, y + h - .009, z], [pipe, y + h + .009, z], .019)
  }
  const rose = showerRose()
  rose.position.set(pipe + out * .2, y + 2.0, z)
  g.add(rose)
  const wheel = valveWheel()
  wheel.position.set(pipe, y + 1.1, z)
  wheel.rotation.y = out * Math.PI / 2
  g.add(wheel)
}

// A plastic bucket of stored water with a long handled scoop resting in it.
// Building 2 keeps the plain pail: it is left as made, so the moulded one is asked for.
export function bucketAndScoop(g: T.Object3D, x: number, y: number, z: number, immersion = 0, moulded = false) {
  // Moulded red plastic, scuffed, with a rolled rim, two strengthening ribs and a wire handle lying over the back.
  if (moulded) mouldedPail(g, x, y, z)
  else {
    const pail = new T.Mesh(new T.CylinderGeometry(.16, .125, .3, 20, 1, true), paint('#a5402f'))
    pail.position.set(x, y + .15, z)
    g.add(pail)
  }
  bar(g, [x, y, z], [x, y + .012, z], .125, '#a5402f', 20)
  bar(g, [x, y + .24, z], [x, y + .244, z], .148, '#7f9ea4', 20)
  const scoop = y - immersion
  bar(g, [x + .05, scoop + .25, z - .02], [x + .05, scoop + .32, z - .02], .06, '#3f6c9a', 14)
  bar(g, [x + .05, scoop + .31, z - .02], [x - .14, scoop + .42, z + .08], .012, '#3f6c9a')
}

function mouldedPail(g: T.Object3D, x: number, y: number, z: number) {
  const plastic = shopFinish('mouldplastic', .38, 0, '#c4503c', .5)
  const wall = plastic.clone()
  wall.side = T.DoubleSide
  const pail = new T.Mesh(new T.CylinderGeometry(.16, .125, .3, 28, 1, true), wall)
  pail.position.set(x, y + .15, z)
  g.add(pail)
  for (const [h, radius, tube] of [[.3, .161, .007], [.27, .157, .003], [.05, .131, .003]]) {
    const rib = new T.Mesh(new T.TorusGeometry(radius, tube, 6, 36), plastic)
    rib.rotation.x = Math.PI / 2
    rib.position.set(x, y + h, z)
    g.add(rib)
  }
  const handle = new T.Mesh(new T.TorusGeometry(.162, .004, 5, 28, Math.PI), galvanised())
  handle.position.set(x, y + .275, z)
  handle.rotation.x = -Math.PI / 2 - .55
  g.add(handle)
  for (const side of [-1, 1]) bar(g, [x + side * .155, y + .275, z], [x + side * .17, y + .275, z], .012, '#8f3626', 10)
}
