import * as T from 'three'
import { random, rod, box, wire } from '../../../../engine/objects'
import { selfLight } from '../self-light'
import { channelPaint, curtainPaint, hoodPaint, paintUpright, shutterPaint } from './paint'
import { hangings } from './hangings'
import { floorSoil, poleHook } from './fittings'
import { extrude, offset, sheetBand, unwrap, type Point } from './profile'

// The folded sheet of the hood in section, from the back edge over the top to the lip on the street side.
// Each point is [x, y] from the coil's axle.
const hood: Point[] = [[.098, -.056], [.098, .068], [.066, .103], [-.05, .103], [-.092, .082], [-.099, .064], [-.103, -.048]]

// A roller shutter wound up above its opening: folded sheet hood and coil, a few courses still hanging in their
// channels, the bottom rail with its handles and lock, and the hook pole that pulls it down. Metres. The street
// is toward -X, the opening runs along z from `from` to `to`, and the coil's axle is at x, height `top`.
// Nothing reaches past z = from or below `floor`. The hood needs .11 m above `top` and .11 m either side of x;
// the pole stands up to .22 m toward the street.
// `jamb` is the wall face behind the far channel, which has no return wall to screw to.
export function rolledShutter(x: number, from: number, to: number, top = 2.02, seed = 2209, floor = 0, jamb = x + .153) {
  const g = new T.Group(), r = random(seed), mid = (from + to) / 2, width = to - from
  const sheet = shutterPaint(seed), iron = new T.MeshStandardMaterial({ color: '#57544c', roughness: .5, metalness: .65 })
  const rust = new T.MeshStandardMaterial({ color: '#6a3d24', roughness: .85 })
  const zinc = new T.MeshStandardMaterial({ color: '#66645b', roughness: .48, metalness: .75 })
  const add = (geometry: T.BufferGeometry, material: T.Material) => {
    const mesh = new T.Mesh(geometry, material)
    g.add(mesh)
    return mesh
  }
  // A slotted screw head standing proud of a face that looks toward -X.
  const screw = (at: number, y: number, z: number) => {
    rod(g, [at - .0003, y, z], [at - .0032, y, z], .0065, zinc, 10)
    box(g, [at - .0036, y, z], [.0004, .0095, .0018], '#14110c')
  }

  // The wound curtain: its outer turns show as ridges under the hood.
  const coil = add(new T.CylinderGeometry(.07, .07, width - .03, 32).rotateX(Math.PI / 2), sheet)
  coil.position.set(x, top, mid)
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2 + .2
    rod(g, [x + Math.cos(a) * .07, top + Math.sin(a) * .07, from + .016], [x + Math.cos(a) * .07, top + Math.sin(a) * .07, to - .016], .0048, sheet, 8)
  }

  // The hood, its hemmed lip, two pressed ribs and the lap where two sheets meet.
  const moved = (points: Point[]) => points.map(([u, v]): Point => [x + u, top + v])
  const tin = hoodPaint(seed)
  const unrolled = (mesh: T.Mesh) => unwrap(mesh, p => [(p.z - from) / width, (p.y - top - (p.x - x) * .7 + .12) / .3])
  unrolled(add(extrude(sheetBand(moved(hood), .003), from + .009, to - .009), tin))
  rod(g, [x - .103, top - .048, from + .0095], [x - .103, top - .048, to - .0095], .0058, sheet, 12)
  for (const v of [.035, -.014]) {
    const u = -.099 - (.064 - v) * .036
    unrolled(rod(g, [x + u, top + v, from + .0095], [x + u, top + v, to - .0095], .0042, tin, 10))
  }
  unrolled(add(extrude(sheetBand(moved(offset([...hood.slice(2, -1), [-.1029, -.045]], .0016)), .0022), mid - .022, mid + .022), tin))
  for (const z of [from + .03, mid - .012, mid + .012, to - .03]) for (const v of [.052, .012]) {
    screw(x - .099 - (.064 - v) * .036 - .0012, top + v, z)
  }
  // End plates, a little larger than the hood, carried down to take the channels.
  const cheek: Point[] = moved([[.1, -.092], [.1, .069], [.067, .105], [-.051, .105], [-.094, .083], [-.101, .064], [-.106, -.05], [-.092, -.092]])
  for (const z of [from + .002, to - .008]) {
    add(extrude(cheek, z, z + .006), sheet)
  }
  // Two cleats fix the hood's back to the head of the door frame.
  for (const z of [from + .14, to - .14]) box(g, [x + .1045, top + .048, z], [.014, .024, .05], iron)

  // The courses still hanging: one pressed section after another, each bellied out and hooked into the next.
  const face = x - .075, pitch = .042, courses = 4, hang = top - .002
  const front: Point[] = []
  for (let i = 0; i < courses; i++) {
    for (const [dx, dy] of [[.0012, 0], [-.0035, .1], [-.0068, .27], [-.0078, .5], [-.0064, .72], [-.0028, .88], [.0016, .93], [-.0022, .965]]) {
      front.push([face + dx, hang - (i + dy) * pitch])
    }
  }
  const low = hang - courses * pitch
  front.push([face + .0012, low])
  const curtain = add(extrude([...front, ...front.map(([u, v]): Point => [u + .004, v]).reverse()], from + .012, to - .012), curtainPaint(seed, courses, [.3, .7]))
  unwrap(curtain, p => [(p.z - from) / width, (p.y - low) / (hang - low)])

  // Bottom rail: an angle with its foot turned in, two lift handles, the keyway and an open padlock in the hasp.
  const foot = low - .02, rail = face - .011
  const angle: Point[] = [[rail, foot - .021], [rail + .002, foot - .023], [rail + .02, foot - .023], [rail + .02, foot - .017],
    [rail + .012, foot - .017], [rail + .012, foot + .021], [rail + .01, foot + .023], [rail + .002, foot + .023], [rail, foot + .021]]
  add(extrude(angle, from + .013, to - .013, .0008), sheet)
  for (const s of [-1, 1]) {
    const z = mid + s * width * .2
    wire(g, [[rail, foot + .004, z - .05], [rail - .027, foot - .016, z - .038], [rail - .027, foot - .016, z + .038], [rail, foot + .004, z + .05]], .0058, iron)
    for (const k of [-.05, .05]) rod(g, [rail + .0006, foot + .004, z + k], [rail - .006, foot + .004, z + k], .012, iron, 12)
  }
  rod(g, [rail + .0006, foot, mid], [rail - .007, foot, mid], .016, new T.MeshStandardMaterial({ color: '#a8894a', roughness: .34, metalness: .85 }), 16)
  box(g, [rail - .007, foot, mid], [.002, .012, .0035], '#16130e')
  for (let z = from + .07; z < to - .05; z += .11) if (Math.abs(z - mid) > .03) rod(g, [rail + .0006, foot + .013, z], [rail - .0026, foot + .013, z], .0042, iron, 8)
  hangings(g, rail, foot, mid + width * .34, seed)

  // One bent section per guide. Leave a millimetre above the shoe and below the hood cheek.
  const shoeTop = floor + .012
  const lower = shoeTop + .001, upper = top - .093, height = upper - lower
  const screws = Array.from({ length: 6 }, (_, i) => .11 + i * .162)
  for (const [z, s] of [[from, 1], [to, -1]]) {
    const at = (d: number) => z + s * d
    // Keep both returns in the same section. A separate strip here would duplicate the flange face.
    const outline = guide.map(([dx, depth]): Point => [face + dx, -at(depth)])
    const track = add(extrude(outline, lower, upper).rotateX(-Math.PI / 2), channelPaint(seed + s, screws))
    // Follow the folded sheet from the front lip, around the web and out to the rear lip.
    unwrap(track, p => {
      const depth = Math.max(0, (p.z - z) * s - .006)
      const u = T.MathUtils.clamp((p.x - face + .016) / .026, 0, 1)
      return [(.036 + u * .026 + (2 * u - 1) * depth) / .098, (p.y - lower) / height]
    })
    for (const v of screws) screw(face - .022, lower + v * height, at(.022))
    const shoe: Point[] = [[-.029, .002], [.021, .002], [.021, .039], [.016, .044], [-.024, .044], [-.029, .039]]
    const pad = shoe.map(([dx, depth]): Point => [face + dx, -at(depth)])
    add(extrude(pad, floor + .0016, shoeTop, .001).rotateX(-Math.PI / 2), sheet)
  }
  // The far channel stands off its jamb on three flat straps, each turned onto the wall with two screws.
  for (const v of [.14, .52, .9]) {
    const y = lower + v * height
    const strap: Point[] = [
      [face + .017, .023], [face + .017, .001], [face + .020, -.002], [jamb - .008, -.002],
      [jamb - .007, -.003], [jamb - .007, -.042], [jamb - .003, -.042], [jamb - .003, -.001],
      [jamb - .006, .002], [face + .022, .002], [face + .021, .003], [face + .021, .023],
    ]
    add(extrude(strap, y - .015, y + .015, .0005).rotateX(-Math.PI / 2).translate(0, 0, to), iron)
    for (const dz of [.015, .031]) screw(jamb - .007, y, to + dz)
  }

  poleHook(g, face - .022, to, floor, iron)
  floorSoil(g, face, from, to, floor, r, iron, rust)

  for (const part of g.children) {
    const mesh = part as T.Mesh
    if (mesh.material === sheet) paintUpright(mesh)
  }
  // The porch gets almost no sky, so the paint carries a little light of its own.
  selfLight(g, .07)
  return g
}

// [offset from curtain, distance into opening]. Rolled lips narrow the slot
// to 27 mm, leaving room for the bottom angle as it slides past.
const guide: Point[] = [
  [-.022, .007], [-.0205, .0035], [-.017, .002], [.011, .002], [.0145, .0035], [.016, .007],
  [.016, .040], [.015, .0415], [.013, .042], [.0115, .041], [.011, .039], [.0115, .037],
  [.012, .036], [.012, .008], [.010, .006], [-.016, .006], [-.018, .008], [-.018, .036],
  [-.017, .037], [-.016, .039], [-.017, .041], [-.019, .042], [-.021, .0415], [-.022, .040],
]
