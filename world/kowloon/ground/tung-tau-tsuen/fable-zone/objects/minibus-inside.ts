import * as T from 'three'
import { person } from '../../../../../../components/characters/people'
import { Bag, inRect, random, type XYZ } from './lot-9-kit'
import { AXLES, FLOOR, GUTTER, HW, endPoint, soft } from './minibus-kit'
import { SIZE, part, type BusPaints } from './minibus-paint'
import { DOOR } from './minibus-body'
import { FIGURES, riders, type Rider } from './double-decker-bus-riders'

// What shows through the glass of the minibus: the floor and the step well, the cab, fourteen vinyl seats, the
// passengers and the driver. The passengers are the seated figures baked for the double-decker bus
// (double-decker-bus-riders.ts): the game's own people with their own faces, thinned to about 650 triangles each. The saloon gets no daylight of its own in the game, so its colours are mixed darker
// than they would be outside. Who rides is not recorded: all the people are invented.
const BLACK = '#1b1b1c', LINO = '#4f4a40', VINYL = '#5d3324', VINYL_WORN = '#6c4130', TUBE = '#a9aba6', DASH = '#28272a'
export const SEAT = FLOOR + .42
// Where the wheel sits: the middle of its rim, and how far the column leans.
const HELM: XYZ = [-2.4, 1.38, -.52], HELM_LEAN = .6, HELM_R = .21

// A seat for `places` side by side, facing -x, its cushion middle at (x, z): cushion, back, frame and a grab handle
// on the gangway corner (toward `gangway`, +1 or -1 in z).
function seat(b: Bag, p: BusPaints, x: number, z: number, wide: number, gangway: number, lift = 0) {
  const y = SEAT + lift
  b.put(p.trim, soft(.44, .11, wide, .035), { at: [x, y - .055, z], tint: VINYL })
  b.put(p.trim, soft(.085, .5, wide, .035), { at: [x + .25, y + .2, z], turn: [0, 0, -.12], tint: VINYL })
  // Where the vinyl has gone pale from use: the front of the cushion and the top of the back.
  b.box(p.trim, x - .1, y + .001, z, .2, .004, wide - .1, VINYL_WORN); b.box(p.trim, x + .228, y + .4, z, .02, .09, wide - .08, VINYL_WORN, [0, 0, -.12])
  b.box(p.trim, x + .29, y + .16, z, .012, .44, wide - .06, '#3a3834', [0, 0, -.12])
  for (const side of [-1, 1]) b.box(p.trim, x + .02, FLOOR + (y - .11 - FLOOR) / 2, z + side * (wide / 2 - .06), .035, y - .11 - FLOOR, .035, '#55564f')
  b.box(p.trim, x + .02, y - .12, z, .36, .025, wide - .1, '#55564f')
  const zc = z + gangway * (wide / 2 - .02)
  b.rod(p.bright, [x + .25, y + .4, zc], [x + .28, y + .52, zc], .011, TUBE, 5); b.rod(p.bright, [x + .28, y + .52, zc], [x + .28, y + .52, zc - gangway * .2], .011, TUBE, 5); b.rod(p.bright, [x + .28, y + .52, zc - gangway * .2], [x + .26, y + .43, zc - gangway * .2], .011, TUBE, 5)
}

// The floor in three pieces round the step well, the step, and the boxes over the wheels.
function floor(b: Bag, p: BusPaints) {
  b.box(p.trim, .075, FLOOR - .015, -.23, 5.75, .03, 1.46, LINO)
  b.box(p.trim, (-2.8 + DOOR[0]) / 2, FLOOR - .015, .73, DOOR[0] + 2.8, .03, .46, LINO); b.box(p.trim, (DOOR[1] + 2.95) / 2, FLOOR - .015, .73, 2.95 - DOOR[1], .03, .46, LINO)
  const mid = (DOOR[0] + DOOR[1]) / 2, wide = DOOR[1] - DOOR[0]
  b.box(p.trim, mid, .47, .73, wide, .04, .46, '#3a3833'); b.box(p.trim, mid, .615, .5, wide, .29, .02, '#45423a')
  for (const x of DOOR) b.box(p.trim, x, .615, .73, .02, .29, .46, '#45423a')
  // Ribbed alloy on the edge of the step and of the floor above it.
  b.box(p.bright, mid, .493, .94, wide - .02, .008, .05, '#8f918c'); b.box(p.bright, mid, FLOOR + .002, .52, wide, .008, .05, '#8f918c')
  for (const s of [-1, 1]) AXLES.forEach((ax, i) => b.box(p.trim, ax, FLOOR + .08, s * (HW - .03 - (i ? .3 : .2)), 1.06, .16, i ? .6 : .4, '#3d3a34'))
  // The grab pole at the door and the rail along the ceiling over the gangway.
  b.rod(p.bright, [DOOR[1] + .05, FLOOR, .5], [DOOR[1] + .05, GUTTER + .06, .5], .016, TUBE, 8)
  b.rod(p.bright, [-1.3, GUTTER - .05, .12], [2.5, GUTTER - .05, .12], .014, TUBE, 6)
  for (const x of [-1.3, 0, 1.25, 2.5]) b.rod(p.bright, [x, GUTTER - .05, .12], [x, GUTTER + .13, .12], .01, TUBE, 5)
}

// The cab: dash and instrument hood, the wheel on its column, the engine cover between the front seats, and the
// things a driver keeps to hand. The route board and the fare card stand in the windscreen on the kerb side.
function cab(b: Bag, p: BusPaints) {
  b.put(p.trim, soft(.34, .3, 1.84, .05), { at: [-2.68, 1.16, 0], tint: DASH })
  b.put(p.trim, soft(.2, .12, .46, .04), { at: [-2.66, 1.33, -.52], turn: [0, 0, .25], tint: DASH })
  b.box(p.trim, -2.575, 1.335, -.52, .01, .08, .36, '#0d0d0e', [0, 0, .25]); b.box(p.lens, -2.57, 1.336, -.6, .004, .06, .09, '#c9c6b0', [0, 0, .25]); b.box(p.lens, -2.57, 1.336, -.45, .004, .06, .09, '#c9c6b0', [0, 0, .25])
  const [hx, hy, hz] = HELM, down = (d: number): XYZ => [hx - Math.sin(HELM_LEAN) * d, hy - Math.cos(HELM_LEAN) * d, hz]
  b.put(p.trim, new T.TorusGeometry(HELM_R, .015, 6, 24).rotateX(Math.PI / 2), { at: HELM, turn: [0, 0, -HELM_LEAN], tint: BLACK })
  b.rod(p.trim, down(.05), down(.42), .022, BLACK, 6)
  for (const a of [0, 2.1, 4.2]) b.rod(p.trim, down(.05), [hx + Math.cos(a) * HELM_R * Math.cos(HELM_LEAN), hy - Math.cos(a) * HELM_R * Math.sin(HELM_LEAN), hz + Math.sin(a) * HELM_R], .011, BLACK, 5)
  b.put(p.trim, new T.CylinderGeometry(.045, .045, .03, 10), { at: down(.04), turn: [0, 0, -HELM_LEAN], tint: BLACK })
  // Engine cover, padded on top, with the gear lever and the handbrake beside the driver.
  b.put(p.trim, soft(1.0, .46, .56, .05), { at: [-2.15, FLOOR + .21, -.02], tint: '#34312c' })
  b.box(p.trim, -2.15, FLOOR + .445, -.02, .9, .012, .46, '#4a2f24')
  b.rod(p.bright, [-2.3, FLOOR + .44, -.22], [-2.38, FLOOR + .74, -.24], .009, '#8a8c88', 5); b.put(p.trim, new T.SphereGeometry(.026, 8, 6), { at: [-2.38, FLOOR + .75, -.24], tint: BLACK })
  // The cash tin, a flask, a folded towel and the day's paper on the cover.
  b.box(p.trim, -2.0, FLOOR + .49, .08, .2, .07, .14, '#6f6a5c'); b.box(p.bright, -2.0, FLOOR + .527, .08, .17, .004, .11, '#b9a24a')
  b.put(p.trim, new T.CylinderGeometry(.04, .04, .24, 10), { at: [-2.4, FLOOR + .57, .12], tint: '#7a2a22' }); b.put(p.bright, new T.CylinderGeometry(.034, .04, .04, 10), { at: [-2.4, FLOOR + .71, .12], tint: '#c9cbc6' })
  b.box(p.trim, -1.85, FLOOR + .462, -.14, .2, .02, .14, '#b9a468', [0, .3, 0]); b.box(p.trim, -2.2, FLOOR + .458, .1, .24, .012, .32, '#c9c6b8', [0, -.2, 0])
  // Sun visor, the inside mirror, and a red paper charm on a string (invented).
  b.box(p.trim, -2.62, 2.14, -.5, .02, .14, .5, '#2f3a34', [0, 0, .5]); b.box(p.trim, -2.7, 2.1, 0, .02, .07, .26, BLACK); b.box(p.bright, -2.688, 2.1, 0, .002, .055, .24, '#9fb0b4')
  b.rod(p.trim, [-2.7, 2.06, .0], [-2.7, 1.93, .0], .002, '#7a1c16', 3); b.box(p.trim, -2.7, 1.9, 0, .004, .07, .05, '#b0231a', [.78, 0, 0])
  const board = endPoint(true, .47, 1.6, -.1), fare = endPoint(true, .1, 1.5, -.08)
  b.put(p.body, inRect(new T.BoxGeometry(.5, .31, .006), part.board, SIZE), { at: board.p, turn: [-.12, board.yaw, 0], fixedUV: true })
  b.put(p.body, inRect(new T.BoxGeometry(.15, .15, .004), part.fare, SIZE), { at: fare.p, turn: [-.2, fare.yaw, 0], fixedUV: true })
}

const cloth = ['#aaa69a', '#989da3', '#5c7086', '#733028', '#96896a', '#415843', '#86757b', '#b0ac9f', '#2a4258']
// Where a passenger may sit: the middle of each place on plan, and how much its cushion is raised.
const PLACES: [x: number, z: number, lift: number][] = [
  ...[-.75, 0, .75].flatMap(x => [[x, -.73, x > .5 ? .06 : 0], [x, -.3, x > .5 ? .06 : 0]] as [number, number, number][]),
  ...[-.3, .45, 1.2].map(x => [x, .66, x > .8 ? .06 : 0] as [number, number, number]),
  ...[-.69, -.23, .23, .69].map(z => [2.42, z, .06] as [number, number, number]),
]
export function saloon(b: Bag, p: BusPaints) {
  floor(b, p); cab(b, p)
  // Fourteen seats: the driver's, one beside him, three doubles on the off side, three singles on the kerb side
  // behind the door, and a bench for four across the back.
  seat(b, p, -1.95, -.52, .5, 1); seat(b, p, -1.95, .58, .5, -1)
  for (const x of [-.75, 0, .75]) seat(b, p, x, -.52, .86, 1, x > .5 ? .06 : 0)
  for (const x of [-.3, .45, 1.2]) seat(b, p, x, .66, .5, -1, x > .8 ? .06 : 0)
  seat(b, p, 2.42, 0, 1.86, 0, .06)
}

// Who is aboard, drawn from a fixed seed: a little over half the seats, the window seats first. The seat beside
// the driver is left empty: it is the one place a passenger would be seen through clear glass.
export function passengers(): T.Object3D {
  const r = random(1989), turnTo = new T.Object3D(), seated: Rider[] = []
  // No two neighbours are the same figure.
  let figure = 0
  for (const [x, z, lift] of PLACES) {
    const window = Math.abs(z) > .6
    if (r() > (window ? .72 : .4)) continue
    turnTo.position.set(x - .01 + (r() - .5) * .03, SEAT + lift, z)
    // The figures already look ahead, aside or down; each is turned a little more, and some lean to the window.
    turnTo.rotation.set((r() - .5) * .08, (r() - .5) * .4 + (window && r() < .4 ? -Math.sign(z) * .45 : 0), (r() - .5) * .08)
    turnTo.scale.setScalar(.94 + r() * .1)
    turnTo.updateMatrix()
    figure = (figure + 1 + Math.floor(r() * (FIGURES.length - 1))) % FIGURES.length
    // Shirts and faces are mixed darker than outdoors, as the rest of the saloon is.
    seated.push({ figure, place: turnTo.matrix.clone(), shirt: new T.Color(cloth[Math.floor(r() * cloth.length)]), shade: .66 + r() * .2 })
  }
  return riders(seated)
}

// The driver: a full figure in a white shirt with the sleeves rolled, both hands on the wheel. He is posed once
// the bus stands in the scene, because his hands reach for points in the world.
export function driver(bus: T.Group) {
  let body: ReturnType<typeof person>
  try { body = person('barber', { top: '#d6d2c4', bottom: '#3b3d44', rolled: true }) } catch { return }
  const holder = new T.Group(), b = body.bones
  holder.name = 'minibus-driver'
  holder.add(body.model)
  // The loose strands of his hair are thirty thousand triangles that nobody sees through a windscreen.
  body.model.traverse(o => { if (o.name.endsWith('Strands')) o.visible = false })
  holder.position.set(-1.97, 0, -.52); holder.rotation.y = Math.PI / 2
  bus.add(holder)
  let done = false
  holder.userData.settle = () => {
    if (done) return
    done = true
    for (const [side, out] of [['L', -1], ['R', 1]] as const) { b[`hip${side}`].rotation.set(1.32, 0, out * .14); b[`knee${side}`].rotation.x = -1.1; b[`ankle${side}`].rotation.x = .25 }
    b.torso.rotation.x = -.05; b.neck.rotation.set(-.04, .12, 0)
    holder.updateWorldMatrix(true, true)
    // Sit him on the cushion: it is as high as the underside of his thighs.
    const hip = holder.worldToLocal(b.hipL.getWorldPosition(new T.Vector3()))
    body.model.position.y += SEAT + .07 - hip.y
    holder.updateMatrixWorld(true)
    for (const [side, dz] of [['L', 1], ['R', -1]] as const) {
      body.reach(side, bus.localToWorld(new T.Vector3(HELM[0] + .03, HELM[1] + .02, HELM[2] + dz * HELM_R * .92)), new T.Vector3(0, -1, dz * .5).applyQuaternion(bus.getWorldQuaternion(new T.Quaternion())))
      body.close(side, .85)
    }
    holder.updateMatrixWorld(true)
    body.update(0, .5)
  }
}
