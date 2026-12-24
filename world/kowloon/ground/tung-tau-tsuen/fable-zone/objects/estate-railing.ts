import * as T from 'three'
import { cellUV, parts, type Parts, type V3 } from './canvas-lorry-kit'
import { groundShade } from './canvas-lorry-skins'
import { roadster } from './kerb-bikes-roadster'
import { cell, railingSkins } from './estate-railing-paint'

// The pedestrian railing along the estate kerb: galvanised tube posts with a top and a middle rail, 1.05 m high, in
// 2 m lengths. It runs along x from -12.6 to 12.6 about the origin, with a 6 m gap from -9.5 to -3.5 where the
// bus stops, and at each of its four ends the top rail is turned down into the ground. Brief: ../plan.ts.
// The road is on +z and the estate pavement on -z: a lorry backing in from the road has pushed one length toward
// the pavement, and a bicycle is chained on the pavement side.
// No photograph of this railing is in hand. The type (round galvanised tube, two rails, hooped ends) is the common
// Hong Kong highway pattern of the time; tube sizes, the socket joints, which length is bent, the bills, the placard,
// the rag and the bicycle are invented, and so is every telephone number.
const HIGH = 1.05, TUBE = .024, MID_TUBE = .021, TOP = HIGH - TUBE, MID = .54, HOOP = .19, SINK = .03
const RUNS: [number, number, number][] = [[-12.6, -9.5, 2], [-3.5, 12.6, 8]]
// Where the lorry struck: each dent pushes the rails sideways (z) and down (y), fading over `wide` metres.
const DENTS = [{ x: 3.8, wide: .75, z: -.14, y: -.04 }, { x: 3.62, wide: .2, z: -.07, y: -.025 }, { x: 9.7, wide: .5, z: .04, y: -.01 }, { x: -11.4, wide: .7, z: -.07, y: -.02 }]
const push = (x: number) => DENTS.reduce((sum, d) => sum + d.z * Math.exp(-(((x - d.x) / d.wide) ** 2)), 0)
const drop = (x: number) => DENTS.reduce((sum, d) => sum + d.y * Math.exp(-(((x - d.x) / d.wide) ** 2)), 0)
// The middle of the top rail above x, and the middle of a post at a height (posts lean with the rail they carry).
const top = (x: number): V3 => [x, TOP + drop(x), push(x)]
const onPost = (x: number, y: number): V3 => [x, y, push(x) * Math.max(0, y) / TOP]
type Skins = ReturnType<typeof railingSkins>

// Put a rail's picture in one of the two rows of the rail drawing: 0 sound, 1 scraped.
function inRow(geo: T.BufferGeometry, row: number) {
  const uv = geo.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (row + .04 + uv.getY(i) * .92) / 2)
}

// One run of railing from x0 to x1 in `lengths` equal lengths.
function run(k: Parts, s: Skins, x0: number, x1: number, lengths: number) {
  const xs = Array.from({ length: lengths + 1 }, (_, i) => x0 + (x1 - x0) * i / lengths)
  xs.forEach((x, i) => {
    const first = i === 0, last = i === lengths
    // The foot: a patch of cement in the paving round the tube.
    k.put(s.sheet, cellUV(new T.BoxGeometry(.22, .008, .22), cell('mortar')), [x, .0015, 0], [0, (i * 1.3) % .5 - .25, 0])
    if (!first && !last) {
      // A post up to the rail, and the tee socket that takes the rail over it.
      k.rod(s.post, [x, -SINK, 0], top(x), TUBE, 10, TOP + SINK)
      k.rod(s.rail, onPost(x, TOP - .1), onPost(x, TOP - .012), TUBE + .0045, 10, 2)
      k.rod(s.rail, [x - .055, top(x - .055)[1], top(x - .055)[2]], [x + .055, top(x + .055)[1], top(x + .055)[2]], TUBE + .0045, 10, 2)
      k.box(s.rail, x, top(x)[1] + TUBE + .005, top(x)[2], .014, .008, .014, [0, 0, 0], 2)
    }
    // The cross socket for the middle rail.
    const mid = onPost(x, MID + drop(x) * .6)
    k.rod(s.rail, [mid[0], mid[1] - .04, mid[2]], [mid[0], mid[1] + .04, mid[2]], TUBE + .0045, 10, 2)
    if (last) return
    const next = xs[i + 1], scraped = DENTS.some(d => d.x > x && d.x < next && Math.abs(d.z) > .1)
    // The top rail of this length. At the ends of a run it comes up out of the ground and turns over in a hoop.
    const line: V3[] = [], from = first ? x + HOOP : x, to = i === lengths - 1 ? next - HOOP : next
    if (first) { for (const y of [-SINK, .25, .55, TOP - HOOP - .08]) line.push(onPost(x, y)); for (let a = 0; a < 5; a++) { const t = a / 5 * Math.PI / 2; line.push([x + HOOP * (1 - Math.cos(t)), TOP - HOOP + HOOP * Math.sin(t) + drop(x), push(x)]) } }
    for (let n = Math.ceil((to - from) / .14), j = 0; j <= n; j++) line.push(top(from + (to - from) * j / n))
    if (i === lengths - 1) { for (let a = 1; a <= 5; a++) { const t = a / 5 * Math.PI / 2; line.push([next - HOOP * (1 - Math.sin(t)), TOP - HOOP + HOOP * Math.cos(t) + drop(next), push(next)]) } for (const y of [TOP - HOOP - .08, .55, .25, -SINK]) line.push(onPost(next, y)) }
    inRow(k.pipe(s.rail, line, TUBE, 10, .5, 2, false, .05), scraped ? 1 : 0)
    // The middle rail from socket to socket. It is thinner than the top rail and has bowed further where struck.
    const a = onPost(x, MID + drop(x) * .6), b = onPost(next, MID + drop(next) * .6), points: V3[] = []
    for (let j = 0; j <= 14; j++) {
      const t = j / 14, at = x + (next - x) * t, straight = push(x) + (push(next) - push(x)) * t
      points.push([at, a[1] + (b[1] - a[1]) * t + (drop(at) - (drop(x) + (drop(next) - drop(x)) * t)) * 1.5, a[2] + (b[2] - a[2]) * t + (push(at) - straight) * 1.35])
    }
    inRow(k.pipe(s.rail, points, MID_TUBE, 8, .5, 2, false, .07), scraped ? 1 : 0)
  })
}

// A slip of paper pasted round a post, facing `toward` (an angle about the post, 0 = the road, +z).
function bill(k: Parts, s: Skins, name: 'drain' | 'mover' | 'let' | 'scrap', x: number, y: number, toward: number, high = .23) {
  const p = onPost(x, y), r = TUBE + .0012 + (name === 'scrap' ? 0 : .0006)
  k.put(s.sheet, cellUV(new T.CylinderGeometry(r, r, high, 12, 1, true, toward - .9, 1.8), cell(name)), p, [0, 0, 0])
}

// A chain of welded links through the points, closed, and a brass padlock hanging from it.
function chain(k: Parts, s: Skins, points: V3[]) {
  const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), true, 'catmullrom', .4), n = Math.round(path.getLength() / .021)
  const link = (flat: boolean) => cellUV(new T.TorusGeometry(.0085, .0024, 5, 10).applyMatrix4(new T.Matrix4().makeScale(1.55, 1, 1)).rotateX(flat ? 0 : Math.PI / 2), cell('steel'))
  const q = new T.Quaternion(), e = new T.Euler()
  for (let i = 0; i < n; i++) {
    const at = path.getPointAt(i / n), along = path.getTangentAt(i / n)
    e.setFromQuaternion(q.setFromUnitVectors(new T.Vector3(1, 0, 0), along))
    k.put(s.sheet, link(i % 2 === 0), at.toArray() as V3, [e.x, e.y, e.z])
  }
  const low = points.reduce((a, b) => a[1] < b[1] ? a : b)
  k.put(s.sheet, cellUV(new T.BoxGeometry(.04, .034, .016), cell('brass')), [low[0], low[1] - .04, low[2]], [0, .4, .1])
  k.put(s.sheet, cellUV(new T.TorusGeometry(.012, .003, 5, 10, Math.PI), cell('steel')), [low[0], low[1] - .023, low[2]], [0, .4, .1])
}

export function build(): T.Object3D {
  const k = parts(), s = railingSkins()
  for (const [x0, x1, lengths] of RUNS) run(k, s, x0, x1, lengths)
  // Bills on the posts, new over old, mostly facing the road where the bus queue reads them.
  const east = (i: number) => -3.5 + 16.1 * i / 8
  bill(k, s, 'scrap', east(1), .8, 0, .3); bill(k, s, 'drain', east(1), .84, .2)
  bill(k, s, 'mover', east(2), .76, -.3); bill(k, s, 'let', east(2), .3, 2.6)
  bill(k, s, 'scrap', east(5), .7, .5, .34); bill(k, s, 'let', east(5), .8, -.1)
  bill(k, s, 'drain', east(7), .78, 3.3); bill(k, s, 'scrap', east(7), .34, .2, .3)
  bill(k, s, 'mover', -10.6, .8, .4); bill(k, s, 'scrap', -10.6, .36, -.4, .3)
  // A cardboard placard wired to both rails of the second length, a little askew, its foot curled by rain.
  { const x = east(1.5), g = new T.PlaneGeometry(.5, .36, 6, 4), at = g.attributes.position
    for (let i = 0; i < at.count; i++) { const u = at.getX(i) / .5, v = at.getY(i) / .36; at.setZ(i, .018 * Math.sin(u * 5) * (.5 - v) + (v < -.3 ? (-.3 - v) * .12 : 0)) }
    g.computeVertexNormals()
    k.put(s.sheet, cellUV(g.clone(), cell('card')), [x, .79, TUBE + .009], [.03, 0, -.05])
    k.put(s.sheet, cellUV(g, cell('placard')), [x, .79, TUBE + .012], [.03, 0, -.05])
    for (const dx of [-.2, .2]) { k.pipe(s.rail, [[x + dx, .93, TUBE + .016], [x + dx + .005, .99, TUBE + .02], [x + dx, TOP + TUBE + .003, 0], [x + dx - .004, TOP, -TUBE - .003], [x + dx, .97, .004]], .0012, 4, .5, 2, false, .02) } }
  // A checked rag left to dry over the middle rail.
  { const x = east(6.3), g = new T.PlaneGeometry(.34, .5, 5, 10), at = g.attributes.position
    for (let i = 0; i < at.count; i++) { const u = at.getX(i), v = at.getY(i), side = v > 0 ? 1 : -1, d = Math.abs(v), over = Math.min(d, .035) / .035
      at.setXYZ(i, u + .01 * Math.sin(v * 30), MID + MID_TUBE + .003 - (d > .035 ? d - .035 + .02 : .02 * over * over) - (side < 0 ? 0 : 0), side * (MID_TUBE + .004) * over + .008 * Math.sin(u * 22 + v * 9) * (d > .035 ? 1 : 0)) }
    g.computeVertexNormals()
    k.put(s.sheet, cellUV(g, cell('rag')), [x, 0, 0]) }
  // A black roadster on the pavement side, leaning its saddle and bars on the top rail, chained by the frame to
  // the middle rail.
  const lean = .13, bx = east(4.5) + .1, bz = -.36
  const stand = new T.Matrix4().makeTranslation(bx, 0, bz).multiply(new T.Matrix4().makeRotationY(Math.PI)).multiply(new T.Matrix4().makeRotationX(lean))
  roadster(k, stand, { carrier: false, steer: .22, crank: 1.2, cape: false })
  const frame = new T.Vector3(-.17, .58, 0).applyMatrix4(stand), rail: V3 = [frame.x + .02, MID, 0]
  chain(k, s, [[frame.x - .03, frame.y + .03, frame.z - .03], [frame.x, frame.y - .02, frame.z + .03], [rail[0], MID - .06, -.04], [rail[0] + .01, MID - .03, .035], [rail[0], MID + .035, .0], [rail[0] - .02, MID + .01, -.06]])
  const g = k.finish('estate-railing')
  // The soft shade under each run and under the bicycle.
  for (const [x, w, z, d] of [...RUNS.map(([x0, x1]) => [(x0 + x1) / 2, x1 - x0 + .3, 0, .22]), [bx, 1.9, bz + .05, .5]]) {
    const shade = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), groundShade())
    shade.position.set(x, .013, z)
    g.add(shade)
  }
  return g
}
