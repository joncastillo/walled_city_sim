import * as T from 'three'
import { Bins, rectUV, type Rect } from './lot-5-kit'
import { groundShade } from './canvas-lorry-skins'
import { FRAME, TALL, castings } from './post-box-and-phone-castings'
import { POST, postFinish } from './post-box-and-phone-paint'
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

// The posting slot: the barrel's wall is cut through, so the mouth has a sill, a soffit, two cheeks and the dark of
// the box behind them. Letters fall past a steel guard hung a hand's depth inside.
const SLOT = [1.31, 1.356], MOUTH = .95, THICK = .026, DEEP = .11
function mouth(b: Bins, m: T.Material) {
  const high = SLOT[1] - SLOT[0], mid = (SLOT[0] + SLOT[1]) / 2, inner = R - THICK
  const ring = (y: number, r0: number, tint: string) => b.shape(m, new T.RingGeometry(r0, R, 14, 1, Math.PI / 2 - MOUTH / 2, MOUTH).rotateX(Math.PI / 2), POST.red, tint, [0, y, 0])
  // The thickness of the iron all round the opening, worn to a darker red by sleeves and letters.
  ring(SLOT[0], inner, '#c4a29a'); ring(SLOT[1], inner, '#6a4f48')
  for (const side of [-1, 1]) {
    const a = side * MOUTH / 2, at = (R + inner) / 2
    b.shape(m, new T.PlaneGeometry(THICK, high), POST.red, '#7a625c', [Math.sin(a) * at, mid, Math.cos(a) * at], [0, a - Math.PI / 2, 0])
  }
  // Inside: the guard plate sloping back from above the mouth, and beyond it the unlit inside of the barrel.
  const guard = new T.CylinderGeometry(R - DEEP * .45, R - DEEP, high + .05, 12, 1, true, -MOUTH / 2 - .1, MOUTH + .2)
  b.shape(m, guard, POST.black, '#3a3634', [0, mid + .012, 0])
  // A dark lining just inside the wall, open only behind the mouth, with a floor and a roof: from any angle the
  // eye that looks in past the guard meets the unlit far side of the box and never the red iron.
  const gap = MOUTH + .3, low = SLOT[0] - .05, top = SLOT[1] + .05
  b.shape(m, new T.CylinderGeometry(inner - .002, inner - .002, top - low, 24, 1, true, gap / 2, Math.PI * 2 - gap), POST.black, '#0a0908', [0, (low + top) / 2, 0])
  for (const [y, tint] of [[low, '#141110'], [top, '#0c0a09']] as const) b.shape(m, new T.CircleGeometry(inner - .002, 24).rotateX(Math.PI / 2), POST.black, tint, [0, y, 0])
}

// The pillar box: a tarred plinth, the red barrel, a moulded band, the posting slot under its hood, and the cap.
// The front third from the plinth to the slot is the door, with the words, plate frame and cypher cast on it.
function pillarBox(b: Bins, m: T.Material) {
  // A ring of cement where the pavement was made good round it.
  b.lathe(m, [[.33, 0], [.33, .008], [.27, .016]], POST.concrete, '#f1f0ea', [0, 0, 0], 20)
  b.lathe(m, [[.255, .01], [.255, .24], [.245, .262], [.228, .28], [R, .3]], POST.black, '#ffffff', [0, 0, 0], 28)
  // The barrel in two lengths so the paint is not stretched, the upper one with a roll moulding under the slot band.
  b.lathe(m, [[R, .3], [R, .86]], POST.red, '#ffffff', [0, 0, 0], 28)
  b.lathe(m, [[R, .86], [R, DOOR + .008], [R + .008, DOOR + .016], [R + .008, DOOR + .03], [R, DOOR + .038], [R, SLOT[0]]], POST.red, '#f6f0ee', [0, 0, 0], 28)
  // The barrel is open across the front at the height of the posting slot, and whole above it.
  b.shape(m, new T.CylinderGeometry(R, R, SLOT[1] - SLOT[0], 24, 1, true, MOUTH / 2, Math.PI * 2 - MOUTH), POST.red, '#f6f0ee', [0, (SLOT[0] + SLOT[1]) / 2, 0])
  b.lathe(m, [[R, SLOT[1]], [R, 1.42]], POST.red, '#f6f0ee', [0, 0, 0], 28)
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
  // The castings on the door: their faces a little rubbed and paler, their edges holding the dirt.
  const cast = castings(R + .004, foot, DOOR, arc), onRed = (geo: T.BufferGeometry) => {
    const uv = geo.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, ...rectUV(POST.red, .1 + uv.getX(i) * .8, .1 + uv.getY(i) * .8))
    return geo
  }
  b.shape(m, onRed(cast.faces), null, '#fff4f0'); b.shape(m, onRed(cast.edges), null, '#c9b4ae')
  // The white enamel collection plate inside the frame cast on the door, and the loose tablet for the next
  // collection in its own holder beside it.
  const high = DOOR - foot, plateTop = DOOR - (FRAME[1] + 4) / TALL * high, plateLow = DOOR - (FRAME[1] + FRAME[3] - 4) / TALL * high
  front(b, m, POST.plate, R + .0065, plateLow, plateTop, (FRAME[2] - 8) / 384 * arc)
  front(b, m, POST.tablet, R + .0065, plateLow + .01, plateLow + .075, .3, '#f4f1e8', .74)
  // The posting slot: a dark mouth in the band above the door, a lip under it and a hood over it to throw the rain off.
  mouth(b, m)
  band(b, m, R + .034, 1.357, 1.384, 1.16, '#f0e4e0')
  band(b, m, R + .012, 1.294, 1.309, 1.1, '#e2d6d2')
  // Two stickers pasted low on the west side where the postman does not look, one half torn off.
  front(b, m, [POST.stickers[0] + 128, POST.stickers[1], 128, 192], R + .0012, .92, 1.07, .46, '#e9e4d8', -1.9)
  front(b, m, [POST.stickers[0], POST.stickers[1], 128, 110], R + .0012, .78, .87, .46, '#ddd8cc', -2.25)
  // Hinge knuckles on the door's east edge.
  for (const y of [.5, 1.1]) b.rod(m, [Math.sin(1.02) * (R + .008), y, Math.cos(1.02) * (R + .008)], [Math.sin(1.02) * (R + .008), y + .07, Math.cos(1.02) * (R + .008)], .009, POST.red, '#d9cfcc', 8, true)
}
