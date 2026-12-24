import * as T from 'three'
import { Bins, rectUV, type Rect } from './lot-5-kit'
import { groundShade } from './canvas-lorry-skins'
import { FRAME, POST, TALL, postFinish } from './post-box-and-phone-paint'
import { kiosk } from './post-box-and-phone-kiosk'

// A red cast-iron pillar box and, 1.5 m east of it, a public telephone under a half-hood, on the estate pavement of
// Tung Tau Tsuen Road, 1989. Both face the road (+z). Brief: ../plan.ts. Within x -1 to 2.5, z -0.6 to 0.6.
// Sources: none for these two; the brief's words and general memory of the types. The box is a British-cast
// cylinder pillar of the present reign (E II R cypher), as Hong Kong's Post Office set up until 1997; its exact
// pattern, the plate's hours, the kiosk and every sticker are invented or provisional (see the part files).
// Parts: -paint (the one map), -kiosk (the telephone). The pillar box is below.
const R = .215, DOOR = 1.25

export function build(): T.Object3D {
  const g = new T.Group(), b = new Bins(89), finish = postFinish()
  g.name = 'post-box-and-phone'
  pillarBox(b, finish)
  kiosk(b, finish, 1.5)
  b.into(g, 'post-phone')
  // Soft shade where each thing meets the pavement.
  for (const [x, z, w, d] of [[0, 0, 1.0, .9], [1.5, -.12, 1.2, 1.0]]) {
    const shade = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), groundShade())
    shade.position.set(x, .009 + x * .001, z)
    g.add(shade)
  }
  return g
}

// Part of a cylinder standing a hair outside the box and carrying a whole swatch, centred on the front (+z).
function front(b: Bins, m: T.Material, rect: Rect, radius: number, y0: number, y1: number, span: number, tint = '#ffffff', heading = 0) {
  const geo = new T.CylinderGeometry(radius, radius, y1 - y0, Math.max(6, Math.round(span * 14)), 1, true, heading - span / 2, span), uv = geo.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, ...rectUV(rect, uv.getX(i), uv.getY(i)))
  b.shape(m, geo, null, tint, [0, (y0 + y1) / 2, 0])
}

// A solid curved rib standing out of the barrel across the front: outer face, top, underside and both ends.
function band(b: Bins, m: T.Material, outer: number, y0: number, y1: number, span: number, tint: string) {
  const from = -span / 2, flat = (y: number, shade: string) => b.shape(m, new T.RingGeometry(R - .002, outer, 16, 1, Math.PI / 2 - span / 2, span).rotateX(Math.PI / 2), POST.red, shade, [0, y, 0])
  b.shape(m, new T.CylinderGeometry(outer, outer, y1 - y0, 16, 1, true, from, span), POST.red, tint, [0, (y0 + y1) / 2, 0])
  flat(y1, tint); flat(y0, '#6a1511')
  for (const side of [-1, 1]) {
    const a = side * span / 2, mid = (R - .002 + outer) / 2
    b.shape(m, new T.PlaneGeometry(outer - R + .002, y1 - y0), POST.red, '#c9bdb8', [Math.sin(a) * mid, (y0 + y1) / 2, Math.cos(a) * mid], [0, a - Math.PI / 2, 0])
  }
}

// The pillar box: a tarred plinth, the red barrel, a moulded band, the posting slot under its hood, and the cap.
// The front third from the plinth to the slot is the door, with the words, plate frame and cypher cast on it.
function pillarBox(b: Bins, m: T.Material) {
  // A ring of cement where the pavement was made good round it.
  b.lathe(m, [[.33, 0], [.33, .008], [.27, .016]], POST.concrete, '#f1f0ea', [0, 0, 0], 20)
  b.lathe(m, [[.255, .01], [.255, .24], [.245, .262], [.228, .28], [R, .3]], POST.black, '#ffffff', [0, 0, 0], 28)
  // The barrel in two lengths so the paint is not stretched, the upper one with a roll moulding under the slot band.
  b.lathe(m, [[R, .3], [R, .86]], POST.red, '#ffffff', [0, 0, 0], 28)
  b.lathe(m, [[R, .86], [R, DOOR + .008], [R + .008, DOOR + .016], [R + .008, DOOR + .03], [R, DOOR + .038], [R, 1.42]], POST.red, '#f6f0ee', [0, 0, 0], 28)
  // The cap: an overhanging rim with a bead, then a low dome. Sun-bleached on top.
  b.lathe(m, [[R, 1.42], [R + .03, 1.432], [R + .045, 1.45], [R + .045, 1.475], [R + .036, 1.485], [R + .03, 1.5]], POST.red, '#f2e6e2', [0, 0, 0], 28)
  b.lathe(m, [[R + .03, 1.5], [R, 1.53], [.15, 1.562], [.07, 1.582], [0, 1.588]], POST.red, '#ead9d2', [0, 0, 0], 28)
  // The door and its castings, a few millimetres proud of the barrel.
  const foot = .34, arc = 2.0
  front(b, m, POST.door, R + .004, foot, DOOR, arc)
  for (const y of [foot, DOOR]) {
    const lip = new T.RingGeometry(R, R + .004, 20, 1, Math.PI / 2 - arc / 2, arc).rotateX(Math.PI / 2)
    b.shape(m, lip, POST.red, '#8d1a15', [0, y, 0])
  }
  // The white enamel collection plate inside the frame cast on the door, and the loose tablet for the next
  // collection in its own holder beside it.
  const high = DOOR - foot, plateTop = DOOR - (FRAME[1] + 4) / TALL * high, plateLow = DOOR - (FRAME[1] + FRAME[3] - 4) / TALL * high
  front(b, m, POST.plate, R + .0065, plateLow, plateTop, (FRAME[2] - 8) / 384 * arc)
  front(b, m, POST.tablet, R + .0065, plateLow + .01, plateLow + .075, .3, '#f4f1e8', .74)
  // The posting slot: a dark mouth in the band above the door, a lip under it and a hood over it to throw the rain off.
  front(b, m, POST.plastic, R + .0015, 1.31, 1.356, .95, '#0c0c0c')
  band(b, m, R + .034, 1.357, 1.384, 1.16, '#f0e4e0')
  band(b, m, R + .012, 1.294, 1.309, 1.1, '#e2d6d2')
  // Two stickers pasted low on the west side where the postman does not look, one half torn off.
  front(b, m, [POST.stickers[0] + 128, POST.stickers[1], 128, 192], R + .0012, .92, 1.07, .46, '#e9e4d8', -1.9)
  front(b, m, [POST.stickers[0], POST.stickers[1], 128, 110], R + .0012, .78, .87, .46, '#ddd8cc', -2.25)
  // Hinge knuckles on the door's east edge.
  for (const y of [.5, 1.1]) b.rod(m, [Math.sin(1.02) * (R + .008), y, Math.cos(1.02) * (R + .008)], [Math.sin(1.02) * (R + .008), y + .07, Math.cos(1.02) * (R + .008)], .009, POST.red, '#d9cfcc', 8, true)
}
