import * as T from 'three'
import { cellUV, metreUV, parts, type Parts, type V3 } from './canvas-lorry-kit'
import { bake, bar, chain, coil, cord, guard, scaleUV, sleeve, spokedWheel, toothed, turnAbout, wire, type Wheel } from './kerb-bikes-parts'
import { bikeSkins, cell } from './kerb-bikes-skins'

// A black roadster bicycle of the heavy Chinese pattern: lugged frame, 26 inch wheels, rod brakes, sprung leather
// saddle, rear carrier and a prop stand on the near side. Built with its front toward +x and its wheels on y 0,
// upright; the caller leans it onto the stand. Sizes are typical of the type, not measured from one machine.
export type RoadsterOptions = {
  // A big goods carrier over the front wheel instead of a lamp.
  carrier: boolean
  // How far the bars are turned, radians (positive: toward the near side, -z, the way the bicycle leans).
  steer: number
  // Where the cranks have stopped, radians.
  crank: number
  // A rolled rain cape under the carrier's spring clip.
  cape: boolean
}

const R = .335, REAR: [number, number] = [-.52, R], FRONT: [number, number] = [.52, R], BB: [number, number] = [-.08, .285], SEAT: [number, number] = [-.25, .86]
// The steering axis: a point on it at the foot of the head tube and its direction up (a head angle of 68 degrees).
const HEAD: V3 = [.295, .775, 0], UP: V3 = [-.3746, .9272, 0]
const onAxis = (d: number, forward = 0): V3 => [HEAD[0] + UP[0] * d + UP[1] * forward, HEAD[1] + UP[1] * d - UP[0] * forward, 0]
// Where the prop stand's foot rests, so the caller can find the lean that puts it on the ground.
export const standFoot: V3 = [-.3, .0175, -.2]
export const roadsterLean = Math.atan2(standFoot[1], -standFoot[2])

const wheel: Wheel = { r: R, tyre: .018, half: .013, flange: .024, span: .056, barrel: .013, spokes: 36, tread: 44 }

export function roadster(k: Parts, place: T.Matrix4, o: RoadsterOptions) {
  const s = bikeSkins(), body = parts(), front = parts()
  const E = s.enamel, C = s.chrome, P = s.pictures, skin = { tyre: s.rubber, rim: C, spoke: s.alloy, hub: C }
  const tube = (k2: Parts, a: V3, b: V3, r: number) => k2.rod(E, a, b, r, 12, .25)
  const v = (p: [number, number], z = 0): V3 => [p[0], p[1], z]
  const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

  // Frame: seat, top and down tubes meeting at lugs, the head tube, bottom bracket shell, seat and chain stays.
  const headTop = onAxis(.125), headLow = onAxis(-.012), topEnd = onAxis(.098, -.012), downEnd = onAxis(.02, -.012)
  const lugged = (a: V3, b: V3, r: number) => { tube(body, a, b, r); for (const t of [0, 1]) tube(body, mix(a, b, t ? .93 : 0), mix(a, b, t ? 1 : .07), r + .0022) }
  lugged(v(BB), v(SEAT), .0143)
  lugged(v(SEAT), topEnd, .0127)
  lugged(v(BB), downEnd, .0143)
  tube(body, headLow, headTop, .0185)
  for (const d of [-.016, .129]) body.rod(C, onAxis(d - .006), onAxis(d + .006), .0205, 14, .25)
  body.put(E, metreUV(new T.CylinderGeometry(.021, .021, .07, 14).rotateX(Math.PI / 2), .25), v(BB))
  for (const z of [-1, 1]) {
    tube(body, [SEAT[0] + .004, SEAT[1] - .018, z * .018], [REAR[0] + .012, REAR[1] + .012, z * .062], .007)
    tube(body, [BB[0] - .02, BB[1], z * .03], [REAR[0] + .02, REAR[1], z * .062], .009)
    body.box(E, REAR[0] + .004, REAR[1] + .002, z * .062, .04, .034, .004, [0, 0, 0], .25)
  }
  // Bridges between the stays, where the mudguard bolts on.
  tube(body, [-.165, .29, -.03], [-.165, .29, .03], .007)
  tube(body, [-.317, .716, -.03], [-.317, .716, .03], .006)
  // The maker's transfer along the down tube (both sides) and a brass badge on the head tube.
  for (const z of [-1, 1] as const) sleeve(body, P, cell('transfer'), mix(v(BB), downEnd, .32), mix(v(BB), downEnd, .78), .0149, z, 1.9)
  body.put(P, cellUV(new T.CylinderGeometry(.0192, .0192, .05, 10, 1, true, -Math.PI * .28, Math.PI * .56).rotateY(Math.PI / 2), cell('badge')), onAxis(.06), [0, 0, Math.atan2(-UP[0], UP[1])])

  // Seat pillar and the sprung leather saddle.
  body.rod(C, v(SEAT), [SEAT[0] - .02, SEAT[1] + .075, 0], .011, 10, .25)
  saddle(body, [SEAT[0] - .03, SEAT[1] + .1, 0])

  // Rear mudguard with its white tail and red reflector, and its wire stays.
  const gs: [number, number][] = [[-.031, -.02], [-.029, -.006], [-.017, 0], [.017, 0], [.029, -.006], [.031, -.02]]
  body.put(E, scaleUV(guard(REAR[0], REAR[1], R + .018, -.28, 3.45, gs, 34), 5, .28))
  body.put(P, cellUV(guard(REAR[0], REAR[1], R + .0195, 2.9, 3.45, gs.map(([a, b]) => [a * 1.02, b]), 6), cell('white')))
  const ra = 3.08, rr = R + .022
  bar(body, P, cell('reflector'), [REAR[0] + rr * Math.cos(ra), REAR[1] + rr * Math.sin(ra), 0], [REAR[0] + (rr + .012) * Math.cos(ra), REAR[1] + (rr + .012) * Math.sin(ra), 0], .02, 12)
  for (const z of [-1, 1]) wire(body, C, [REAR[0], REAR[1], z * .068], [REAR[0] + (R + .012) * Math.cos(2.62), REAR[1] + (R + .012) * Math.sin(2.62), z * .03], .0025, 5)

  // Rear carrier: a rack of steel rod with a sprung clip, on stays to the axle.
  const top = .722
  body.pipe(E, [[-.325, top, -.07], [-.8, top, -.07], [-.83, top, -.045], [-.83, top, .045], [-.8, top, .07], [-.325, top, .07]], .0055, 6, .08, .25)
  for (const x of [-.72, -.6, -.48, -.36]) tube(body, [x, top, -.07], [x, top, .07], .0045)
  for (const z of [-1, 1]) {
    tube(body, [-.75, top, z * .07], [REAR[0] - .004, REAR[1] + .004, z * .072], .0055)
    tube(body, [-.325, top, z * .07], [-.3, .745, z * .024], .0055)
  }
  body.pipe(C, [[-.37, top + .012, -.045], [-.74, top + .016, -.045], [-.76, top + .016, 0], [-.74, top + .016, .045], [-.37, top + .012, .045]], .004, 5, .1, .25)
  coil(body, C, [-.37, top + .012, -.05], [-.37, top + .012, .05], .009, 12, .0018)
  if (o.cape) {
    // A rain cape rolled and pushed under the clip.
    const roll = new T.CapsuleGeometry(.036, .2, 4, 12).rotateZ(Math.PI / 2)
    body.put(P, cellUV(roll, cell('cape')), [-.57, top + .034, 0], [0, .06, 0], [1, .8, 1.25])
  }

  // Transmission: chainwheel and cranks, block pedals, freewheel, the chain and a guard over its upper run.
  const cz = .045, big = .093, small = .0404
  body.put(C, toothed(46, big, .003, 5, .055, .022, .012), [BB[0], BB[1], cz], [0, 0, o.crank])
  body.put(C, toothed(20, small, .003), [REAR[0], REAR[1], cz])
  body.put(C, new T.CylinderGeometry(.028, .028, .022, 14).rotateX(Math.PI / 2), [REAR[0], REAR[1], cz - .008])
  chain(body, P, cell('grease'), [BB[0], BB[1], big], [REAR[0], REAR[1], small], cz, .014)
  body.rod(C, [BB[0], BB[1], -.068], [BB[0], BB[1], .068], .008, 8, .25)
  for (const z of [-1, 1]) {
    const a = o.crank + (z > 0 ? 0 : Math.PI), end: V3 = [BB[0] + Math.cos(a) * .165, BB[1] + Math.sin(a) * .165, z * .066]
    body.box(C, (BB[0] + end[0]) / 2, (BB[1] + end[1]) / 2, z * .066, .19, .022, .011, [0, 0, a], .25)
    body.rod(C, end, [end[0], end[1], z * .165], .005, 6, .25)
    // The pedal hangs with its heavy side down, never quite level.
    const tilt = .35 * z
    for (const dx of [-.026, .026]) body.put(s.rubber, new T.BoxGeometry(.022, .02, .084), [end[0] + dx * Math.cos(tilt), end[1] + dx * Math.sin(tilt), z * .122], [0, 0, tilt])
    for (const dz of [.078, .166]) body.put(C, new T.BoxGeometry(.082, .016, .003), [end[0], end[1], z * dz], [0, 0, tilt])
  }
  const cover = new T.Shape()
  cover.moveTo(REAR[0] + .06, REAR[1] + .07)
  cover.lineTo(BB[0] - .02, BB[1] + .122)
  cover.absarc(BB[0], BB[1], .122, 1.75, -.35, true)
  cover.absarc(BB[0], BB[1], .09, -.35, 1.3, false)
  cover.lineTo(REAR[0] + .06, REAR[1] + .034)
  cover.closePath()
  body.put(E, metreUV(new T.ExtrudeGeometry(cover, { depth: .0016, bevelEnabled: false, curveSegments: 14 }), .25), [0, 0, cz + .012])
  for (const [x, y] of [[BB[0] - .19, BB[1] + .085], [BB[0] + .03, BB[1] + .1]]) body.rod(C, [x, y, cz + .012], [x, y, cz - .03], .003, 5, .25)

  // Prop stand on the near side, down, with the bolt and plate that clamp it behind the bottom bracket.
  body.box(E, -.165, .283, -.026, .05, .012, .05, [0, 0, 0], .25)
  body.rod(C, [-.17, .28, -.04], standFoot, .0085, 8, .25)
  body.rod(C, standFoot, [standFoot[0] + .008, standFoot[1] + .016, standFoot[2] + .011], .011, 8, .25)

  // Rear wheel and the brake stirrup that pulls blocks up under its rim, worked by a rod along the down tube.
  spokedWheel(body, skin, wheel, v(REAR))
  const rim = R - .049
  for (const z of [-1, 1]) {
    body.put(s.rubber, new T.BoxGeometry(.042, .012, .011), [REAR[0] + rim * Math.cos(.62), REAR[1] + rim * Math.sin(.62), z * .017], [0, 0, .62 - Math.PI / 2])
    body.pipe(C, [[REAR[0] + rim * Math.cos(.62), REAR[1] + rim * Math.sin(.62), z * .021], [REAR[0] + (rim - .02) * Math.cos(.62), REAR[1] + (rim - .02) * Math.sin(.62), z * .032], [BB[0] - .06, BB[1] + .03, z * .036], [BB[0] + .0, BB[1] - .03, z * .012]], .003, 5, .2, .25)
  }
  wire(body, C, [BB[0], BB[1] - .03, 0], [BB[0] + .03, BB[1] - .026, 0], .004, 5)
  wire(body, C, [BB[0] + .03, BB[1] - .026, .012], mix(v(BB), downEnd, .94).map((n, i) => i === 1 ? n - .026 : i === 2 ? .012 : n) as V3, .003, 5)

  // The front end, built straight ahead and then turned about the steering axis.
  frontEnd(front, o)
  bake(k, body.finish('roadster-frame'), place)
  bake(k, front.finish('roadster-front'), place.clone().multiply(turnAbout(HEAD, UP, o.steer)))
}

// Fork, wheel, mudguard, stem, bars with rod brake levers, bell, and a lamp or the goods carrier.
function frontEnd(k: Parts, o: RoadsterOptions) {
  const s = bikeSkins(), E = s.enamel, C = s.chrome, P = s.pictures, skin = { tyre: s.rubber, rim: C, spoke: s.alloy, hub: C }
  const crown = onAxis(-.03)
  k.box(E, crown[0], crown[1], 0, .034, .024, .12, [0, 0, Math.atan2(-UP[0], UP[1])], .25)
  for (const z of [-1, 1]) {
    k.pipe(E, [[crown[0], crown[1], z * .05], [.366, .6, z * .05], [.418, .475, z * .05], [.472, .385, z * .05], [FRONT[0], FRONT[1], z * .05]], .0105, 8, .5, .25)
    k.box(E, FRONT[0] - .004, FRONT[1] + .004, z * .05, .03, .03, .004, [0, 0, .6], .25)
  }
  spokedWheel(k, skin, { ...wheel, span: .05 }, [FRONT[0], FRONT[1], 0])
  const gs: [number, number][] = [[-.031, -.02], [-.029, -.006], [-.017, 0], [.017, 0], [.029, -.006], [.031, -.02]]
  k.put(E, scaleUV(guard(FRONT[0], FRONT[1], R + .018, .42, 3.5, gs, 30), 4, .28))
  for (const z of [-1, 1]) for (const a of [.6, 3.2]) wire(k, C, [FRONT[0], FRONT[1], z * .056], [FRONT[0] + (R + .012) * Math.cos(a), FRONT[1] + (R + .012) * Math.sin(a), z * .03], .0025, 5)
  // Quill stem and its expander bolt, then the swept-back bars and rubber grips.
  const stemTop = onAxis(.2), clamp = onAxis(.2, .05)
  k.rod(C, onAxis(.12), stemTop, .0115, 10, .25)
  k.rod(C, stemTop, clamp, .0115, 10, .25)
  k.rod(C, onAxis(.2), onAxis(.212), .008, 6, .25)
  const [bx, by] = clamp
  k.rod(C, [bx, by, -.022], [bx, by, .022], .016, 10, .25)
  const half = (z: number): V3[] => [[bx, by, 0], [bx + .008, by + .004, z * .09], [bx - .012, by + .028, z * .18], [bx - .085, by + .036, z * .23], [bx - .2, by + .03, z * .239]]
  for (const z of [-1, 1]) {
    k.pipe(C, half(z), .011, 8, .4, .25)
    k.rod(s.rubber, [bx - .1, by + .035, z * .233], [bx - .212, by + .03, z * .24], .016, 10, .05)
    k.rod(s.rubber, [bx - .098, by + .035, z * .233], [bx - .104, by + .035, z * .2335], .02, 10, .05)
    // Rod brake lever under the grip, pivoted beside the stem.
    k.pipe(C, [[bx + .012, by - .03, z * .03], [bx + .012, by - .022, z * .1], [bx - .01, by + .0, z * .175], [bx - .08, by + .008, z * .215], [bx - .185, by + .004, z * .223]], .0042, 5, .4, .25)
  }
  // Pull rods from the levers down to the front stirrup, and its blocks under the rim.
  const rim = R - .049, at = 1.86
  const shoe: V3 = [FRONT[0] + rim * Math.cos(at), FRONT[1] + rim * Math.sin(at), 0]
  k.pipe(C, [[bx + .012, by - .03, .03], [bx + .03, by - .12, .03], [crown[0] + .04, crown[1] + .03, .034], [shoe[0] - .012, shoe[1] + .03, .034], [shoe[0], shoe[1], .022]], .003, 5, .3, .25)
  k.pipe(C, [[shoe[0], shoe[1], .022], [shoe[0] - .012, shoe[1] + .03, .034], [shoe[0] - .016, shoe[1] + .04, 0], [shoe[0] - .012, shoe[1] + .03, -.034], [shoe[0], shoe[1], -.022]], .003, 5, .3, .25)
  for (const z of [-1, 1]) k.put(s.rubber, new T.BoxGeometry(.042, .012, .011), [shoe[0], shoe[1], z * .017], [0, 0, at - Math.PI / 2])
  wire(k, C, [bx + .012, by - .03, -.03], [bx + .016, by - .075, -.03], .003, 5)
  // Bell on the off side bar.
  k.put(C, new T.SphereGeometry(.027, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), [bx - .01, by + .036, .16])
  k.rod(C, [bx - .01, by + .036, .16], [bx - .04, by + .04, .185], .003, 5, .25)
  if (o.carrier) carrier(k)
  else {
    // A lamp on a bracket from the headset, and a bottle dynamo on the fork that runs on the tyre wall.
    const lamp = onAxis(.09, .075)
    k.pipe(E, [onAxis(.132, .018), onAxis(.13, .05), [lamp[0] - .03, lamp[1], 0]], .005, 5, .3, .25)
    k.put(C, new T.LatheGeometry([[.001, -.05], [.02, -.045], [.036, -.02], [.041, .01], [.043, .018]].map(([r, y]) => new T.Vector2(r, y)), 16).rotateZ(-Math.PI / 2), lamp)
    k.put(P, cellUV(new T.CircleGeometry(.04, 18), cell('lamp')), [lamp[0] + .017, lamp[1], 0], [0, Math.PI / 2, 0])
    k.rod(C, [.435, .5, -.068], [.452, .56, -.064], .017, 10, .25)
    k.rod(s.rubber, [.452, .56, -.064], [.458, .58, -.06], .011, 8, .05)
    k.pipe(s.rubber, [[.435, .5, -.068], [.4, .6, -.056], [.345, .74, -.03], [lamp[0] - .03, lamp[1] - .02, -.01]], .0022, 4, .4, .05)
  }
}

// The big front carrier of a delivery bicycle: a frame of flat bar and rod, a rail behind, struts to the axle
// and something roped on it.
function carrier(k: Parts) {
  const s = bikeSkins(), E = s.enamel, P = s.pictures
  const y = .752, x0 = .37, x1 = .75, w = .16
  k.pipe(E, [[x0, y, -w], [x1, y, -w], [x1, y, w], [x0, y, w]], .007, 6, .04, .25, true)
  for (const x of [.45, .53, .61, .69]) k.box(E, x, y, 0, .022, .005, w * 2, [0, 0, 0], .25)
  k.box(E, (x0 + x1) / 2, y - .004, 0, x1 - x0, .005, .022, [0, 0, 0], .25)
  // The back rail keeps a load off the head tube and the brake rods.
  k.pipe(E, [[x0, y, -w], [x0 - .012, y + .17, -w + .01], [x0 - .012, y + .17, w - .01], [x0, y, w]], .007, 6, .06, .25)
  k.rod(E, [x0 - .006, y + .085, -w + .005], [x0 - .006, y + .085, w - .005], .005, 6, .25)
  for (const z of [-1, 1]) {
    k.rod(E, [x1 - .06, y, z * w], [FRONT[0], FRONT[1], z * .06], .0065, 6, .25)
    k.rod(E, [x0 + .02, y, z * w * .5], [onAxis(-.03)[0] + .012, onAxis(-.03)[1], z * .04], .0065, 6, .25)
  }
  // An empty sack folded in four on the carrier, under two straps cut from an inner tube.
  const sack = new T.SphereGeometry(1, 16, 10), p = sack.attributes.position, uv = sack.attributes.uv
  const soft = (n: number, e: number) => Math.sign(n) * Math.abs(n) ** e
  for (let i = 0; i < p.count; i++) {
    const px = soft(p.getX(i), .4), py = soft(p.getY(i), .7), pz = soft(p.getZ(i), .4)
    p.setXYZ(i, px * .15, py * .03 * (1 + .25 * Math.sin(px * 5 + pz * 3) + (py > 0 ? .3 * Math.cos(pz * 2.2) : 0)), pz * .13)
    uv.setXY(i, px * .5 + .5, pz * .5 + .5)
  }
  sack.computeVertexNormals()
  k.put(P, cellUV(sack, cell('sack')), [.565, y + .034, .01], [0, .12, 0])
  for (const x of [.5, .64]) cord(k, P, cell('strap'), [[x, y - .004, -w], [x, y + .05, -.137], [x, y + .084, -.06], [x + .01, y + .088, .02], [x, y + .082, .09], [x, y + .05, .155], [x, y - .004, w]], .006, 4, .5)
}
// A leather saddle: the top is a stretched hide, humped at the back and narrow at the nose, on a wire frame with two
// coil springs behind. top: the middle of its upper face.
function saddle(k: Parts, top: V3) {
  const s = bikeSkins(), rows = 12, cols = 11
  const hide = new T.BufferGeometry(), pos: number[] = [], uv: number[] = [], index: number[] = []
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const u = i / (rows - 1), a = (j / (cols - 1) - .5) * Math.PI, x = -.13 + u * .27
    // Broad behind, drawn in to the nose; both ends rounded off and the edge turned down all round.
    const end = u < .12 ? Math.sqrt(1 - (1 - u / .12) ** 2) : u > .9 ? Math.sqrt(Math.max(0, 1 - ((u - .9) / .1) ** 2)) : 1
    const wide = (.02 + .088 * (1 - T.MathUtils.smoothstep(u, .25, .85))) * Math.max(.04, end)
    const drop = (1 - Math.cos(a)) * .042 + (1 - end) * .03
    pos.push(top[0] + x, top[1] - drop + .012 * Math.cos(u * 4.2) - .006, top[2] + Math.sin(a) * wide)
    uv.push(u, j / (cols - 1))
  }
  for (let i = 0; i < rows - 1; i++) for (let j = 0; j < cols - 1; j++) { const a = i * cols + j; index.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols) }
  hide.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); hide.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); hide.setIndex(index); hide.computeVertexNormals()
  k.put(s.pictures, cellUV(hide, cell('saddle')))
  const [x, y, z] = top
  for (const side of [-1, 1]) {
    k.pipe(s.enamel, [[x - .11, y - .045, z + side * .055], [x - .02, y - .06, z + side * .022], [x + .1, y - .04, z + side * .012], [x + .125, y - .03, z]], .0035, 5, .4, .25)
    coil(k, s.chrome, [x - .11, y - .1, z + side * .055], [x - .11, y - .04, z + side * .055], .017, 5, .0032)
  }
  k.rod(s.enamel, [x - .11, y - .1, z - .06], [x - .11, y - .1, z + .06], .004, 5, .25)
  for (const side of [-1, 1]) k.rod(s.enamel, [x - .11, y - .1, z + side * .055], [x + .0, y - .065, z + side * .02], .0035, 5, .25)
  k.box(s.enamel, x + .005, y - .066, z, .04, .022, .05, [0, 0, 0], .25)
}
