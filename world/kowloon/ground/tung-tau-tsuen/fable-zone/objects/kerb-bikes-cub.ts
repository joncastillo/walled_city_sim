import * as T from 'three'
import { cellUV, metreUV, parts, sheet, type Parts, type V3 } from './canvas-lorry-kit'
import { bake, bar, block, coil, guard, loft, scaleUV, spokedWheel, turnAbout, type Station, type Wheel } from './kerb-bikes-parts'
import { basket, crate } from './kerb-bikes-load'
import { bikeSkins, cell, paintCell } from './kerb-bikes-skins'

// A Honda Super Cub of the C70 pattern, the delivery motorbike of 1980s Hong Kong: pressed steel spine and rear
// body, cream leg shield, leading-link front fork, horizontal engine, enclosed chain, 17 inch wire wheels.
// Built with its front toward +x and both wheels on y 0; the caller tips it onto the centre stand.
// Overall sizes follow the maker's figures (1.8 m long, 1.18 m wheelbase, about .64 m over the bars); the shapes
// between are drawn from memory of the type, not measured.
const FRONT: [number, number] = [.59, .275], REAR: [number, number] = [-.59, .275]
// Steering axis: where it meets the ground and its direction up (a 63 degree head, 75 mm of trail).
const FOOT: V3 = [.665, 0, 0], UP: V3 = [-.454, .891, 0]
const wheel: Wheel = { r: .275, tyre: .029, half: .021, flange: .056, span: .074, barrel: .05, spokes: 36, tread: 30 }
// The carrier's top, for whatever is strapped on it.
export const cubCarrier = { x0: -.895, x1: -.5, y: .731 }

export function superCub(k: Parts, place: T.Matrix4, steer: number) {
  const s = bikeSkins(), body = parts(), front = parts()
  const E = s.enamel, C = s.chrome, A = s.alloy, P = s.pictures, paint = s.paint, RED = paintCell('red'), CREAM = paintCell('cream')
  const skin = { tyre: s.rubber, rim: C, spoke: s.alloy, hub: A }
  const red = (g: T.BufferGeometry, at: V3 = [0, 0, 0], turn: V3 = [0, 0, 0]) => body.put(paint, cellUV(g, RED), at, turn)

  // The pressed spine from the steering head down and back, and the rear body it runs into, which holds the tank.
  red(loft([[.262, .835, .012, .02], [.245, .8, .036, .052], [.2, .71, .04, .056], [.13, .585, .043, .056], [.05, .492, .046, .056], [-.04, .458, .052, .058], [-.13, .49, .064, .075], [-.2, .56, .078, .095]], 4, 14))
  // The body is one deep pressing: flat-flanked, level along the top under the seat and carrier, and deep enough
  // behind the dampers to come down onto the mudguard, so guard and body read as one piece as on the real machine.
  red(loft([[-.1, .54, .02, .03], [-.14, .56, .07, .1, 3.5], [-.25, .598, .09, .108, 5], [-.42, .606, .094, .108, 6], [-.6, .6, .09, .108, 6], [-.76, .588, .076, .108, 5], [-.86, .59, .058, .09, 4], [-.9, .6, .03, .055, 3], [-.908, .605, .006, .02]], 4, 18))
  // A raised swage along each flank, as pressed into the real body to stiffen it.
  for (const z of [-1, 1]) red(loft([[-.2, .575, .004, .008, 2], [-.4, .57, .005, .01, 2], [-.65, .575, .005, .009, 2], [-.84, .6, .003, .006, 2]], 3, 6).translate(0, 0, z * .0915))
  // Rear mudguard: a deep valance round the top of the wheel, part of the same pressing.
  red(guard(REAR[0], REAR[1], .308, .3, 2.98, [[-.07, -.085], [-.073, -.02], [-.05, 0], [.05, 0], [.073, -.02], [.07, -.085]], 26))
  // Cream side covers under the seat, each with the maker's emblem.
  for (const z of [-1, 1]) {
    const cover = new T.SphereGeometry(1, 16, 10)
    cover.scale(.135, .082, .022)
    body.put(paint, cellUV(cover, [CREAM[0], CREAM[1] + .25, CREAM[2], CREAM[3]]), [-.25, .525, z * .094], [0, 0, .12])
    body.put(P, cellUV(new T.PlaneGeometry(.085, .053), cell('seventy')), [-.25, .527, z * .1165], [0, z > 0 ? 0 : Math.PI, z * .12])
  }
  legShield(body)
  seat(body)

  // Engine: crankcase with its round covers, the finned barrel lying forward, head and plug.
  const round = (m: T.Material, x: number, y: number, z: number, r: number, len: number, sides = 20) => body.put(m, metreUV(new T.CylinderGeometry(r, r, len, sides).rotateX(Math.PI / 2), .25), [x, y, z])
  round(A, -.02, .3, 0, .092, .15)
  round(A, -.13, .315, 0, .074, .14)
  body.box(A, -.07, .37, 0, .15, .06, .12, [0, 0, -.1], .25)
  round(A, -.03, .3, .086, .084, .03, 24); round(A, -.03, .3, .104, .06, .012, 20)
  round(A, 0, .31, -.086, .07, .04, 24); round(A, 0, .31, -.108, .03, .008, 12)
  for (const [x, y] of [[-.03, .3], [0, .31]]) for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + .3, z = x < 0 ? .102 : -.107, r = x < 0 ? .074 : .058; round(C, x + Math.cos(a) * r, y + Math.sin(a) * r, z, .0045, .006, 6) }
  body.put(A, new T.CylinderGeometry(.04, .042, .15, 14).rotateZ(Math.PI / 2), [.14, .318, 0], [0, 0, .08])
  for (let i = 0; i < 9; i++) body.box(A, .075 + i * .0165, .313 + i * .0013, 0, .0045, .112, .106, [0, 0, .08], .25)
  body.box(A, .235, .326, 0, .05, .1, .098, [0, 0, .08], .25)
  body.box(A, .262, .329, 0, .012, .084, .084, [0, 0, .08], .25)
  body.rod(C, [.235, .326, -.049], [.24, .33, -.085], .007, 6, .25)
  body.rod(E, [.24, .33, -.085], [.243, .333, -.105], .011, 8, .25)
  // Carburettor and its cable, half hidden behind the shield.
  body.box(A, .1, .43, 0, .06, .07, .05, [0, 0, .3], .25)
  // Exhaust: a pipe out of the head, down and back along the off side into a long silencer.
  body.pipe(C, [[.235, .285, .03], [.225, .22, .075], [.12, .178, .118], [-.06, .178, .132], [-.22, .19, .136]], .0135, 8, .4, .25)
  body.put(C, scaleUV(loft([[-.2, .19, .014, .014], [-.25, .193, .03, .03], [-.33, .2, .041, .041], [-.6, .236, .043, .043], [-.8, .262, .04, .04], [-.86, .27, .03, .03], [-.868, .271, .012, .012]], 3, 12), 2.6, 1).translate(0, 0, .14))
  body.rod(E, [-.868, .271, .14], [-.89, .274, .14], .009, 8, .25)
  body.box(E, -.6, .29, .12, .03, .08, .006, [0, 0, 0], .25)

  // Swing arm, the chain case on the near side, and the rear dampers.
  for (const z of [-1, 1]) red(loft([[-.14, .3, .013, .024, 6], [-.35, .29, .013, .026, 6], [REAR[0] - .02, REAR[1], .013, .022, 6]], 2, 8).translate(0, 0, z * .095))
  const run = new T.Shape()
  run.absarc(-.09, .3, .058, Math.PI / 2 - .12, Math.PI * 1.5 + .12, true)
  run.absarc(REAR[0], REAR[1], .096, Math.PI * 1.5 + .12, Math.PI / 2 - .12, true)
  run.closePath()
  body.put(E, metreUV(new T.ExtrudeGeometry(run, { depth: .034, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 2, curveSegments: 14 }), .25), [0, 0, -.146])
  round(C, -.36, .292, -.153, .014, .004, 10)
  for (const z of [-1, 1]) {
    const low: V3 = [-.575, .3, z * .128], mid: V3 = [-.548, .46, z * .128], high: V3 = [-.526, .6, z * .128]
    coil(body, C, low, mid, .02, 9, .0038)
    body.rod(C, low, mid, .009, 8, .25)
    bar(body, paint, RED, mid, high, .026, 12)
    body.rod(C, [high[0], high[1], z * .1], [high[0], high[1], z * .14], .008, 6, .25)
    body.rod(C, [low[0], low[1], z * .1], [low[0], low[1], z * .14], .008, 6, .25)
  }
  spokedWheel(body, skin, wheel, [REAR[0], REAR[1], 0])
  round(A, REAR[0], REAR[1], .04, .062, .012, 20)

  // Foot rest bar, brake pedal (off side), heel-and-toe gear lever (near side) and the kick starter.
  body.rod(E, [.02, .2, -.235], [.02, .2, .235], .011, 8, .25)
  for (const z of [-1, 1]) body.rod(s.rubber, [.02, .2, z * .15], [.02, .2, z * .25], .019, 10, .05)
  body.pipe(E, [[-.07, .205, .125], [.04, .2, .15], [.11, .232, .2]], .008, 6, .4, .25)
  body.box(E, .125, .236, .2, .05, .008, .045, [0, 0, .2], .25)
  body.rod(E, [-.03, .285, -.125], [-.03, .285, -.15], .01, 8, .25)
  body.pipe(E, [[.12, .245, -.205], [.07, .235, -.16], [-.03, .285, -.15], [-.11, .25, -.165], [-.17, .24, -.205]], .007, 6, .4, .25)
  for (const x of [.125, -.175]) body.rod(s.rubber, [x, x > 0 ? .246 : .241, -.185], [x, x > 0 ? .246 : .241, -.235], .011, 8, .05)
  body.pipe(C, [[-.12, .315, .1], [-.125, .318, .155], [-.2, .385, .172], [-.262, .425, .172]], .009, 6, .3, .25)
  body.rod(s.rubber, [-.262, .425, .172], [-.3, .48, .166], .013, 8, .05)

  // Centre stand, down: two legs splayed to feet behind the engine. The side stand stays folded.
  for (const z of [-1, 1]) {
    body.pipe(E, [[-.14, .2, z * .07], [-.17, .1, z * .12], [-.2, -.012, z * .155]], .011, 6, .4, .25)
    body.box(E, -.203, -.012, z * .16, .05, .008, .04, [0, 0, 0], .25)
  }
  body.rod(E, [-.17, .1, -.12], [-.17, .1, .12], .008, 6, .25)
  body.rod(E, [-.14, .2, -.09], [-.14, .2, .09], .012, 8, .25)
  body.pipe(E, [[-.2, -.004, -.165], [-.24, .02, -.21], [-.27, .06, -.22]], .007, 5, .4, .25)
  body.pipe(E, [[-.09, .2, -.11], [-.2, .185, -.135], [-.33, .17, -.14]], .008, 6, .4, .25)

  // Rear carrier of chromed tube, tail lamp, turn signals on stalks and the number plate under them.
  const c = cubCarrier
  body.pipe(C, [[c.x1, c.y - .008, -.1], [c.x0 + .03, c.y - .008, -.1], [c.x0, c.y - .008, -.07], [c.x0, c.y - .008, .07], [c.x0 + .03, c.y - .008, .1], [c.x1, c.y - .008, .1]], .008, 8, .08, .25)
  for (const x of [-.6, -.7, -.8]) body.rod(C, [x, c.y - .008, -.1], [x, c.y - .008, .1], .006, 6, .25)
  body.rod(C, [c.x1, c.y - .008, -.1], [c.x1, c.y - .008, .1], .007, 6, .25)
  for (const z of [-1, 1]) {
    body.rod(C, [-.82, c.y - .008, z * .1], [-.79, .665, z * .07], .007, 6, .25)
    body.rod(C, [c.x1 + .02, c.y - .008, z * .1], [c.x1 + .02, .68, z * .085], .007, 6, .25)
    body.rod(C, [-.86, .618, z * .05], [-.872, .618, z * .135], .006, 6, .25)
    const lens = new T.SphereGeometry(.026, 12, 8)
    lens.scale(1.25, 1, .7)
    body.put(P, cellUV(lens, cell('amber')), [-.874, .618, z * .14])
  }
  red(new T.BoxGeometry(.05, .06, .09), [-.895, .606, 0], [0, 0, .12])
  block(body, P, cell('tail'), [-.922, .6, 0], [.012, .05, .08], [0, 0, .12])
  body.box(E, -.905, .5, 0, .004, .15, .03, [0, 0, -.14], .25)
  body.box(E, -.918, .47, 0, .004, .136, .162, [0, 0, -.14], .25)
  body.put(P, cellUV(new T.PlaneGeometry(.156, .13), cell('plate')), [-.9212, .47, 0], [-.0, -Math.PI / 2, 0], [1, 1, 1]).applyMatrix4(turnAbout([-.9212, .47, 0], [0, 0, 1], -.14))
  crate(body, [(c.x0 + c.x1) / 2 - .002, c.y, 0], .385, .3, .24)

  frontEnd(front)
  bake(k, body.finish('cub-body'), place)
  bake(k, front.finish('cub-front'), place.clone().multiply(turnAbout(FOOT, UP, steer)))
}

// The leg shield: one moulding that wraps the spine below the lamp and spreads into two wings in front of the
// rider's legs, cut away in the middle where the barrel pokes through.
function legShield(k: Parts) {
  const s = bikeSkins(), CREAM = paintCell('cream')
  const at = (table: [number, number][], y: number) => { for (let i = 0; i < table.length - 1; i++) { const [y0, v0] = table[i], [y1, v1] = table[i + 1]; if (y <= y0 && y >= y1) return v0 + (v1 - v0) * (y0 - y) / (y0 - y1) } return table[table.length - 1][1] }
  const nose: [number, number][] = [[.845, .236], [.75, .272], [.66, .302], [.55, .32], [.45, .318], [.35, .3], [.27, .268], [.24, .245]]
  const wide: [number, number][] = [[.845, .046], [.78, .072], [.7, .135], [.6, .205], [.5, .242], [.4, .25], [.3, .244], [.24, .228]]
  const back: [number, number][] = [[.845, .03], [.7, .07], [.55, .115], [.4, .14], [.24, .15]]
  const rows = 29, cols = 17
  const shield = sheet(rows, cols, (i, j) => {
    const y = .845 - i / (rows - 1) * .605, q = j / (cols - 1) * 2 - 1
    return [[at(nose, y) - at(back, y) * Math.abs(q) ** 2.2, y, at(wide, y) * q], [.04 + j / (cols - 1) * .92, 1 - i / (rows - 1)], null]
  }, (i, j) => i >= 20 && j >= 6 && j <= 9)
  k.put(s.paint, cellUV(shield, CREAM))
  // The rolled edge that stiffens each wing.
  for (const side of [-1, 1]) {
    const edge: V3[] = []
    for (let i = 3; i < rows; i++) { const y = .845 - i / (rows - 1) * .605; edge.push([at(nose, y) - at(back, y), y, at(wide, y) * side]) }
    const g = k.pipe(s.paint, edge, .0055, 5, .5, 1, false, .04), uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, CREAM[0] + .02, CREAM[1] + .3 + .4 * (i / uv.count))
  }
  // The maker's name across each wing.
  for (const side of [-1, 1]) k.put(s.pictures, cellUV(new T.PlaneGeometry(.11, .0275), cell('wing')), [at(nose, .56) - .028, .56, side * .125], [0, Math.PI / 2 - side * .5, 0])
}

// The seat: a long pad, broad behind and narrow in front, on a pressed base that hinges up over the filler cap.
function seat(k: Parts) {
  const s = bikeSkins(), pad = new T.SphereGeometry(1, 20, 12), p = pad.attributes.position, uv = pad.attributes.uv
  const soft = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e
  for (let i = 0; i < p.count; i++) {
    const x = soft(p.getX(i), .5), y = soft(p.getY(i), .6), z = soft(p.getZ(i), .55), taper = 1 - .3 * (x * .5 + .5) ** 1.5
    // The top is crowned across, dips where the rider sits and kicks up at the back.
    const top = y < 0 ? 0 : (.016 * Math.max(0, -x) ** 2 - .008 * Math.max(0, x) ** 2 - .006 * Math.exp(-((x + .1) ** 2) * 6)) * (1 - Math.abs(z) ** 3)
    p.setXYZ(i, -.29 + x * .225, .742 + y * .046 * (1 + .12 * Math.cos(x * 2.2)) + top, z * .128 * taper)
    uv.setXY(i, x * .46 + .5, z * .46 + .5)
  }
  pad.computeVertexNormals()
  k.put(s.pictures, cellUV(pad, cell('seat')))
  k.box(s.enamel, -.29, .706, 0, .38, .008, .15, [0, 0, 0], .25)
  // A bright bead round the foot of the pad, and the pillion strap across it.
  const bead: V3[] = []
  for (let i = 0; i < 28; i++) {
    const a = i / 28 * Math.PI * 2, x = soft(Math.cos(a) * .9, .5), z = soft(Math.sin(a) * .9, .55)
    bead.push([-.29 + x * .225, .714, z * .128 * (1 - .3 * (x * .5 + .5) ** 1.5)])
  }
  k.pipe(s.chrome, bead, .0035, 5, .5, .25, true, .02)
  k.pipe(s.rubber, [[-.33, .716, -.118], [-.33, .768, -.1], [-.33, .792, -.05], [-.33, .797, 0], [-.33, .792, .05], [-.33, .768, .1], [-.33, .716, .118]], .0055, 5, .5, .05, false, .02)
}

// Everything that turns with the bars: pressed fork with leading links, wheel, mudguard, the handlebar cowl with
// headlamp, speedometer and turn signals, grips, the one brake lever, mirrors and the wire basket.
function frontEnd(k: Parts) {
  const s = bikeSkins(), E = s.enamel, C = s.chrome, A = s.alloy, P = s.pictures, paint = s.paint, RED = paintCell('red')
  const red = (g: T.BufferGeometry, at: V3 = [0, 0, 0], turn: V3 = [0, 0, 0]) => k.put(paint, cellUV(g, RED), at, turn)
  // Fork legs: tapering pressings each side of the wheel, bridged under the lamp.
  const leg: Station[] = [[.3, .7, .016, .034, 6], [.345, .62, .016, .034, 6], [.43, .455, .015, .028, 6], [.522, .268, .014, .022, 6], [.532, .25, .008, .012, 6]]
  for (const z of [-1, 1]) {
    red(loft(leg, 3, 8).translate(0, 0, z * .08))
    // The leading link from the foot of the leg forward to the axle, and the little damper that works it.
    red(new T.BoxGeometry(.095, .028, .012), [.56, .267, z * .064], [0, 0, .28])
    k.rod(C, [.528, .258, z * .056], [.528, .258, z * .09], .009, 8, .25)
    coil(k, C, [.574, .285, z * .064], [.5, .42, z * .064], .011, 7, .0026)
    k.rod(C, [.574, .285, z * .064], [.5, .42, z * .064], .005, 6, .25)
  }
  red(loft([[-.1, 0, .03, .03, 4], [-.05, 0, .034, .036, 4], [.05, 0, .034, .036, 4], [.1, 0, .03, .03, 4]], 2, 10).rotateY(Math.PI / 2), [.318, .672, 0])
  spokedWheel(k, { tyre: s.rubber, rim: C, spoke: s.alloy, hub: A }, wheel, [FRONT[0], FRONT[1], 0])
  k.put(A, new T.CylinderGeometry(.062, .062, .012, 20).rotateX(Math.PI / 2), [FRONT[0], FRONT[1], -.04])
  k.rod(A, [FRONT[0], FRONT[1], -.046], [FRONT[0] - .06, FRONT[1] + .055, -.05], .006, 6, .25)
  red(guard(FRONT[0], FRONT[1], .308, .1, 3.25, [[-.058, -.06], [-.061, -.016], [-.042, 0], [.042, 0], [.061, -.016], [.058, -.06]], 26))
  // Steering column inside a short shroud, then the cowl: a lamp shell in the middle running out into the bar cover.
  red(loft([[.345, .64, .05, .02, 4], [.335, .68, .085, .034, 4], [.3, .75, .07, .04, 3], [.262, .83, .06, .045, 3], [.25, .87, .04, .03]], 3, 12))
  red(loft([[.13, .925, .02, .02], [.16, .922, .06, .05], [.23, .915, .084, .074], [.29, .907, .091, .085], [.354, .902, .093, .089]], 4, 18))
  k.put(C, new T.TorusGeometry(.088, .007, 6, 24).rotateY(Math.PI / 2), [.357, .902, 0])
  k.put(P, cellUV(new T.CircleGeometry(.084, 24), cell('lamp')), [.361, .902, 0], [0, Math.PI / 2, 0])
  const cover = loft([[-.262, .012, .018, .018], [-.25, .012, .026, .024], [-.16, .006, .034, .03, 3], [-.07, 0, .046, .04, 3], [0, -.002, .05, .044, 3], [.07, 0, .046, .04, 3], [.16, .006, .034, .03, 3], [.25, .012, .026, .024], [.262, .012, .018, .018]], 3, 12)
  red(cover.rotateY(Math.PI / 2), [.19, .95, 0])
  // Speedometer let into the top of the cowl, facing the rider.
  k.put(A, new T.CylinderGeometry(.05, .054, .022, 20), [.2, .984, 0], [0, 0, .5])
  k.put(P, cellUV(new T.CircleGeometry(.046, 20).rotateX(-Math.PI / 2), cell('speedo')), [.1945, .9945, 0], [0, 0, .5])
  for (const z of [-1, 1]) {
    // Turn signals at the ends of the cover, grips, and the switch block.
    const lens = new T.SphereGeometry(.03, 12, 8)
    lens.scale(.7, .8, 1.5)
    k.put(P, cellUV(lens, cell('amber')), [.218, .955, z * .2])
    k.rod(C, [.19, .957, z * .2], [.186, .96, z * .31], .011, 8, .25)
    k.rod(s.rubber, [.189, .958, z * .215], [.186, .96, z * .312], .0165, 10, .04)
    k.box(E, .19, .957, z * .205, .036, .034, .03, [0, 0, 0], .25)
    // Mirrors on long stalks.
    k.pipe(C, [[.185, .972, z * .2], [.175, 1.05, z * .225], [.15, 1.13, z * .262]], .0045, 6, .4, .25)
    k.put(E, new T.CylinderGeometry(.05, .046, .014, 18).rotateZ(Math.PI / 2), [.15, 1.14, z * .262], [0, z * .2, 0], [1, .78, 1])
    const glass = new T.CircleGeometry(.046, 18)
    glass.scale(1, .78, 1)
    k.put(P, cellUV(glass, cell('mirror')), [.142, 1.14, z * .2636], [0, -Math.PI / 2 + z * .2, 0])
  }
  // The front brake lever on the off side only: the clutch is automatic, so the near side bar is bare.
  k.pipe(C, [[.205, .952, .205], [.225, .95, .23], [.232, .952, .31]], .005, 6, .4, .25)
  k.put(C, new T.SphereGeometry(.008, 8, 6), [.232, .952, .313])
  // Brake and speedometer cables down to the hub.
  k.pipe(s.rubber, [[.21, .95, .2], [.31, .9, .16], [.4, .7, .105], [.47, .5, .1], [.55, .33, .052]], .0038, 5, .4, .05)
  k.pipe(s.rubber, [[.22, .93, -.03], [.34, .8, -.1], [.44, .56, -.1], [.53, .36, -.06], [FRONT[0] - .02, FRONT[1] + .03, -.05]], .0034, 5, .4, .05)
  // A flat carrier over the mudguard, bolted to the fork bridge, with the basket on it.
  for (const z of [-1, 1]) {
    k.pipe(C, [[.34, .66, z * .075], [.4, .625, z * .085], [.66, .612, z * .085]], .005, 6, .3, .25)
    k.rod(C, [.6, .612, z * .085], [.585, .36, z * .09], .0045, 6, .25)
  }
  for (const x of [.44, .55, .66]) k.rod(C, [x, .612, -.085], [x, .612, .085], .0045, 6, .25)
  basket(k, .425, .665, .622, .81, .1, .113)
}
