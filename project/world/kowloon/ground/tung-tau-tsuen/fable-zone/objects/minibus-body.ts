import * as T from 'three'
import { Bag, inRect, type Rect, type XYZ } from './lot-9-kit'
import { ARCH, ARCH_TOP, AXLES, BACK, BELT, FRONT, GUTTER, HW, LEAN, ROOF, SILL, TOPW, UC, UPRIGHT, WHEEL, WIN0, WIN1,
  cuts, endPoint, faced, front, frontEdge, grid, grown, gutterRing, loft, rear, rim, rounded, sheet, side, soft, type Hole, type P2, type Place, type Px } from './minibus-kit'
import { SIZE, frontPx, pane, part, rearPx, redPx, roofPx, sidePx, type BusPaints } from './minibus-paint'

// The coachwork of the minibus: walls with their windows let in, the folding door, the roof, lamps, bumpers, mirrors.
const BLACK = '#1b1b1c', ALLOY = '#cfd1cc', LINING = '#8d8872', RED = '#ab2a20'
export const DOOR: [number, number] = [-1.5, -.72], DOOR_TOP = 2.18
// Side windows as [front edge, back edge, how far the sliding half stands open (0 to 1)]. The first on each side is
// the cab window, whose leading edge leans with the windscreen pillar.
const span = (from: number, to: number, n: number, gap: number, open: number[]): [number, number, number][] => {
  const w = (to - from - gap * (n - 1)) / n
  return Array.from({ length: n }, (_, i) => [from + i * (w + gap), from + i * (w + gap) + w, open[i] ?? 0])
}
const WINDOWS = {
  right: [[LEAN, UPRIGHT, .85], ...span(-1.5, 2.74, 5, .1, [0, .5, 0, .9, .2])] as [number, number, number][],
  left: [[LEAN, UPRIGHT, 0], ...span(-.6, 2.74, 4, .1, [.7, 0, .35, 0])] as [number, number, number][],
}

// Body panels are painted outside and lined inside, where the glass lets one look in.
function skin(b: Bag, p: BusPaints, geo: T.BufferGeometry) {
  const inner = geo.clone()
  b.put(p.body, geo, { fixedUV: true })
  b.put(p.lining, inner, { tint: LINING, fixedUV: true })
}
// The texture of a pane: one rectangle of the glass drawing stretched over the opening.
const glassPx = (region: Rect, a0: number, b0: number, a1: number, b1: number): Px => (_, a, b) => [region[0] + (a - a0) / (a1 - a0) * region[2], region[1] + (b1 - b) / (b1 - b0) * region[3]]

// The edge of an opening turned in through the thickness of the wall.
function reveal(b: Bag, m: T.Material, place: Place, points: P2[], deep: number, tint: string, from = 0) {
  const cx = points.reduce((s, q) => s + q[0], 0) / points.length, cy = points.reduce((s, q) => s + q[1], 0) / points.length
  points.forEach((a, i) => {
    const c = points[(i + 1) % points.length]
    b.put(m, grid([0, 1], [0, 1], (t, d) => place(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, from - d * deep), null, 1, [], 0, { toward: place(cx, cy, from - deep / 2) }), { tint })
  })
}
// A raised strip along a wall, with the lips that close it above and below.
function band(b: Bag, m: T.Material, place: Place, as: number[], y0: number, y1: number, out: number, tint: string) {
  b.put(m, grid(as, [y0, y1], place, null, 1, [], out), { tint })
  for (const [y, up] of [[y0, -1], [y1, 1]] as const) b.put(m, grid(as, [0, 1], (a, t) => place(a, y, t * out), null, 1, [], 0, { away: place((as[0] + as[as.length - 1]) / 2, y - up * 2, -2) }), { tint })
}
// The rubber round an opening and the reveal behind it.
function gasket(b: Bag, p: BusPaints, place: Place, points: P2[], r = .05, wide = .02) {
  b.put(p.trim, rim(rounded(grown(points, -.012), r, .08), wide + .012, place, .004), { tint: BLACK })
  reveal(b, p.trim, place, points, .035, '#4a4a44')
}

// A sliding window in its alloy frame: the back half is fixed, the front half slides behind it.
function slider(b: Bag, p: BusPaints, place: Place, [x0, x1, open]: [number, number, number]) {
  const y0 = WIN0, y1 = WIN1, xm = (x0 + x1) / 2, bar = .026
  gasket(b, p, place, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]])
  for (const [a0, a1, c0, c1] of [[x0, x1, y0, y0 + bar], [x0, x1, y1 - bar, y1], [x0, x0 + bar, y0, y1], [x1 - bar, x1, y0, y1], [xm - bar / 2, xm + bar / 2, y0, y1]])
    b.put(p.bright, grid([a0, a1], [c0, c1], place, null, 1, [], -.008), { tint: ALLOY })
  // The bottom rail is a channel: it stands in from the glass and holds the dirt.
  b.put(p.trim, grid([x0, x1], [0, 1], (a, t) => place(a, y0 + bar, -.008 - t * .03), null, 1, [], 0, { toward: place(xm, y1, -.02) }), { tint: '#5c5a50' })
  b.put(p.glass, grid([xm, x1], [y0 + .02, y1 - .02], place, glassPx(pane.side, xm, y0, x1, y1), 512, [], -.016), { fixedUV: true })
  const slide = open * (x1 - xm - .05), a0 = x0 + .02 + slide, a1 = xm + .01 + slide
  b.put(p.glass, grid([a0, a1], [y0 + .02, y1 - .02], place, glassPx(pane.side, a0, y0, a1, y1), 512, [], -.03), { fixedUV: true })
  for (const a of [a0, a1 - .02]) b.put(p.bright, grid([a, a + .02], [y0 + .02, y1 - .02], place, null, 1, [], -.028), { tint: ALLOY })
  // The catch on the sliding half.
  b.put(p.trim, grid([a0 + .03, a0 + .05], [(y0 + y1) / 2 - .04, (y0 + y1) / 2 + .04], place, null, 1, [], -.027), { tint: BLACK })
}

// One leaf of the folding door: a painted frame with a tall pane above the waist and a shorter one below.
function leaf(b: Bag, p: BusPaints, place: Place, x0: number, x1: number, px: Px) {
  const panes: Hole[] = [[x0 + .055, 1.3, x1 - .055, 2.06], [x0 + .055, .62, x1 - .055, 1.16]]
  skin(b, p, grid([x0, x0 + .055, x1 - .055, x1], [SILL + .02, .62, 1.16, 1.3, 2.06, DOOR_TOP - .01], place, px, SIZE, panes))
  for (const [a0, b0, a1, b1] of panes) {
    const points: P2[] = [[a0, b0], [a1, b0], [a1, b1], [a0, b1]]
    b.put(p.trim, rim(rounded(grown(points, -.01), .03), .026, place, .003), { tint: BLACK })
    b.put(p.glass, grid([a0, a1], [b0, b1], place, glassPx(pane.side, a0, b0, a1, b1), 512, [], -.008), { fixedUV: true })
  }
}

function sides(b: Bag, p: BusPaints) {
  for (const s of [1, -1]) {
    const left = s > 0, place = side(s), px = sidePx(left), windows = left ? WINDOWS.left : WINDOWS.right
    const flat: Place = (x, y, out = 0) => [x, y, s * (HW + out)]
    // Below the waist: a skirt cut away over the wheels, and on the kerb side parted for the door.
    const runsOf: [number | null, number | null][] = left ? [[null, DOOR[0]], [DOOR[1], null]] : [[null, null]]
    for (const [from, to] of runsOf) {
      const x0 = from ?? frontEdge(SILL), x1 = to ?? endPoint(false, 1, SILL).p[0], low = new T.Shape(), dip = Math.asin((SILL - WHEEL) / ARCH)
      low.moveTo(x0, SILL)
      for (const ax of AXLES) if (ax > x0 && ax < x1) { low.lineTo(ax - Math.cos(dip) * ARCH, SILL); low.absarc(ax, WHEEL, ARCH, Math.PI - dip, dip, true) }
      low.lineTo(x1, SILL); low.lineTo(to ?? endPoint(false, 1, ARCH_TOP).p[0], ARCH_TOP); low.lineTo(from ?? frontEdge(ARCH_TOP), ARCH_TOP); low.closePath()
      skin(b, p, sheet(low, [], flat, px))
    }
    // The lip turned in round each arch.
    for (const ax of AXLES) b.put(p.both, grid(cuts(-.06, Math.PI + .06, 16), [0, 1], (a, t) => [ax + Math.cos(a) * ARCH, WHEEL + Math.sin(a) * ARCH, s * (HW - t * .05)], null, 1, [], 0, { away: [ax, 5, 0] }), { tint: '#8f8468' })
    // From the arches to the gutter, with the windows (and the door) let in.
    const holes: Hole[] = windows.map(([x0, x1]) => [x0, WIN0, x1, WIN1])
    if (left) holes.push([DOOR[0], 0, DOOR[1], DOOR_TOP])
    const xs = [...new Set([FRONT, BACK, ...holes.flatMap(h => [h[0], h[2]])])].sort((a, c) => a - c)
    skin(b, p, grid(xs, [ARCH_TOP, BELT, WIN0, WIN1, DOOR_TOP, GUTTER], place, px, SIZE, holes))
    for (const w of windows) slider(b, p, place, w)
    // The bright moulding at the waist, and a black rubbing strip along the skirt.
    for (const [from, to] of left ? [[FRONT, DOOR[0]], [DOOR[1], BACK]] : [[FRONT, BACK]]) {
      band(b, p.bright, place, [from, to], BELT - .012, BELT + .014, .009, '#c6c8c4')
      for (const [x0, x1] of clearOfArches(from === FRONT ? frontEdge(.7) : from, to === BACK ? endPoint(false, 1, .7).p[0] : to)) band(b, p.trim, flat, [x0, x1], .685, .725, .012, '#232322')
    }
    // Side repeater, reflector, and on the off side the cab door's handle and the step let into the skirt.
    b.box(p.lens, -2.62, 1.06, s * (HW + .008), .09, .05, .016, '#d98a1e'); b.box(p.lens, 2.7, .82, s * (HW + .006), .1, .045, .012, '#a3201a')
    if (!left) {
      b.box(p.trim, -1.72, 1.12, -HW - .008, .14, .045, .014, BLACK); b.box(p.bright, -1.72, 1.12, -HW - .018, .1, .024, .008, '#c9cbc6')
      b.put(p.trim, new T.CylinderGeometry(.05, .05, .012, 12).rotateX(Math.PI / 2), { at: [.67, .84, -HW - .004], tint: '#cfc6a0' })
    }
    // The mirror: a tall glass on a looped tube arm, bolted to the screen pillar.
    const foot: XYZ = [frontEdge(1.5) + .05, 1.5, s * (hw15 + .0)], head: XYZ = [-2.98, 1.86, s * (HW + .2)]
    b.rod(p.trim, foot, [head[0], 1.58, head[2]], .011, BLACK, 6); b.rod(p.trim, [frontEdge(2.1) + .06, 2.1, s * TOPW], [head[0], 2.12, head[2]], .011, BLACK, 6)
    b.rod(p.trim, [head[0], 1.58, head[2]], [head[0], 2.12, head[2]], .011, BLACK, 6)
    b.put(p.trim, soft(.17, .3, .04, .012), { at: head, turn: [0, Math.PI / 2 + s * .25, 0], tint: BLACK })
    b.put(p.glass, new T.PlaneGeometry(.145, .27), { at: [head[0] + .022, head[1], head[2] + s * .006], turn: [0, Math.PI / 2 + s * .25, 0], fixedUV: true })
    b.box(p.bright, head[0] + .0205, head[1], head[2] + s * .0055, .001, .27, .145, '#aab6ba', [0, s * .25, 0])
  }
}
// A stretch of the skirt as the runs between the wheel arches.
function clearOfArches(x0: number, x1: number) {
  const runs: [number, number][] = []
  let from = x0
  for (const ax of AXLES) if (ax > x0 && ax < x1) { runs.push([from, ax - ARCH - .03]); from = ax + ARCH + .03 }
  runs.push([from, x1])
  return runs.filter(([a, c]) => c - a > .05)
}
const hw15 = HW - (1.5 - BELT) / (GUTTER - BELT) * (HW - TOPW)

// The folding door on the kerb side, shut: two leaves, the rubber where they meet, the handle, the step plate.
function door(b: Bag, p: BusPaints) {
  const wall = side(1), set: Place = (x, y, out = 0) => wall(x, y, out - .03), xm = (DOOR[0] + DOOR[1]) / 2
  reveal(b, p.trim, wall, [[DOOR[0], SILL], [DOOR[1], SILL], [DOOR[1], DOOR_TOP], [DOOR[0], DOOR_TOP]], .05, '#cfc49a')
  leaf(b, p, set, DOOR[0] + .008, xm - .008, sidePx(true)); leaf(b, p, set, xm + .008, DOOR[1] - .008, sidePx(true))
  for (const x of [DOOR[0] + .004, xm, DOOR[1] - .004]) b.put(p.trim, grid([x - .012, x + .012], [SILL + .02, DOOR_TOP - .01], set, null, 1, [], .004), { tint: BLACK })
  b.box(p.bright, xm - .06, 1.23, HW - .014, .03, .16, .03, '#c9cbc6'); b.box(p.bright, xm + .06, 1.23, HW - .014, .03, .16, .03, '#c9cbc6')
  b.box(p.bright, xm, SILL + .012, HW - .02, DOOR[1] - DOOR[0], .024, .06, '#9a9c96')
}

// One end wall: the panel with its window let in, the rubber and the glass.
function endWall(b: Bag, p: BusPaints, isFront: boolean) {
  const place = isFront ? front : rear, px = isFront ? frontPx : rearPx, [ue, y0, y1] = isFront ? [.84, 1.4, 2.2] : [.7, 1.46, 2.1]
  const corner = cuts(UC, 1, 5).filter(u => Math.abs(u - ue) > .03), us = [...new Set([...cuts(-UC, UC, 12), ...corner, ...corner.map(u => -u), ue, -ue])].sort((a, c) => a - c)
  const ys = isFront ? [.46, .77, 1.0, BELT, y0, ...cuts(y0, y1, 4).slice(1), GUTTER] : [.46, .8, BELT, y0, 1.78, y1, GUTTER]
  skin(b, p, grid(us, ys, place, px, SIZE, [[-ue, y0, ue, y1]]))
  const points: P2[] = [[-ue, y0], [ue, y0], [ue, y1], [-ue, y1]]
  gasket(b, p, place, points, .06, .022)
  b.put(p.glass, grid(us.filter(u => Math.abs(u) <= ue + .001), cuts(y0, y1, 4), place, glassPx(isFront ? pane.screen : pane.rear, -ue, y0, ue, y1), 512, [], -.012), { fixedUV: true })
}
// A thing fixed to an end wall at (u, y), standing `out` from it and facing outward.
const mount = (isFront: boolean, u: number, y: number, out: number) => { const { p, yaw } = endPoint(isFront, u, y, out); return { at: p, turn: [0, yaw, 0] as XYZ } }

function nose(b: Bag, p: BusPaints) {
  endWall(b, p, true)
  // Two rectangular sealed beams a side in bright rims, the indicator wrapped round the corner beyond them.
  for (const s of [-1, 1]) {
    for (const u of [.44, .655]) {
      b.put(p.bright, soft(.215, .15, .03, .01), { ...mount(true, s * u, .885, .012), tint: '#c9cbc6' })
      b.put(p.body, inRect(new T.BoxGeometry(.185, .12, .012), part.lamp, SIZE), { ...mount(true, s * u, .885, .03), fixedUV: true })
    }
    b.put(p.lens, soft(.12, .12, .03, .01), { ...mount(true, s * .88, .885, .006), tint: '#d98a1e' })
    b.put(p.lens, soft(.1, .05, .02, .006), { ...mount(true, s * .86, .72, .004), tint: '#e9e6da' })
  }
  b.put(p.body, inRect(new T.BoxGeometry(.34, .16, .006), part.badge, SIZE), { ...mount(true, 0, .885, .004), fixedUV: true })
  band(b, p.bright, front, cuts(-.36, .36, 6), 1.006, 1.02, .008, '#c6c8c4')
  // Wipers parked across the foot of the glass, each on its arm from a spindle in the scuttle.
  for (const u of [-.52, .1]) {
    const pivot = front(u, 1.37, .012), tip = front(u + .46, 1.5, .02)
    b.rod(p.trim, pivot, tip, .006, BLACK, 5)
    b.rod(p.trim, front(u + .2, 1.44, .026), front(u + .7, 1.47, .03), .008, BLACK, 5)
    b.put(p.trim, new T.CylinderGeometry(.016, .016, .03, 8).rotateZ(Math.PI / 2), { at: pivot, tint: '#3a3a38' })
  }
  b.put(p.body, inRect(new T.BoxGeometry(.46, .115, .008), part.plateFront, SIZE), { ...mount(true, 0, .585, .069), fixedUV: true })
}

function tail(b: Bag, p: BusPaints) {
  endWall(b, p, false)
  // Tall lamp clusters at the corners: amber over red over white, in a dark surround.
  for (const s of [-1, 1]) {
    b.put(p.trim, soft(.15, .4, .03, .012), { ...mount(false, s * .87, 1.0, .004), tint: BLACK })
    for (const [y, h, tint] of [[1.13, .11, '#d98a1e'], [1.0, .12, '#a3201a'], [.875, .1, '#e3e0d4']] as const) b.put(p.lens, new T.BoxGeometry(.12, h - .01, .014), { ...mount(false, s * .87, y, .024), tint })
    b.put(p.lens, new T.CylinderGeometry(.04, .04, .012, 12).rotateX(Math.PI / 2), { ...mount(false, s * .6, .7, .006), tint: '#a3201a' })
  }
  // The plate under its lamp, and the handle of the engine cover.
  b.put(p.body, inRect(new T.BoxGeometry(.46, .115, .008), part.plateRear, SIZE), { ...mount(false, 0, .92, .006), fixedUV: true })
  b.put(p.trim, soft(.16, .04, .04, .01), { ...mount(false, 0, 1.0, .016), tint: BLACK })
  b.put(p.bright, soft(.14, .03, .03, .008), { ...mount(false, 0, 1.19, .012), tint: '#c9cbc6' })
}

// A bumper bar that follows the bow of its end and turns the corners onto the sides.
function bumper(b: Bag, p: BusPaints, isFront: boolean) {
  const place = isFront ? front : rear, y0 = .5, y1 = .665, out = .06, tint = '#c4c6c1', us = cuts(-1, 1, 26)
  b.put(p.bright, grid(us, [y0, (y0 + y1) / 2, y1], (u, y, o = 0) => place(u, y, o + (Math.abs(y - (y0 + y1) / 2) < .01 ? .012 : 0)), null, 1, [], out), { tint })
  for (const [y, up] of [[y0, -1], [y1, 1]] as const) b.put(p.bright, grid(us, [0, 1], (u, t) => place(u, y, t * out), null, 1, [], 0, { away: [0, y - up * 3, 0] }), { tint })
  for (const s of [-1, 1]) {
    const x0 = endPoint(isFront, 1, .58).p[0], back = isFront ? .34 : -.3
    b.put(p.bright, grid([x0, x0 + back], [y0, (y0 + y1) / 2, y1], (x, y, o = 0) => [x, y, s * (HW + o + (Math.abs(y - (y0 + y1) / 2) < .01 ? .012 : 0))], null, 1, [], out), { tint })
    b.box(p.bright, x0 + back / 2, (y0 + y1) / 2, s * (HW + out / 2), Math.abs(back), y1 - y0 - .004, out - .004, '#b4b6b1')
    // Rubber over-riders either side of the plate.
    b.put(p.trim, soft(.07, .2, .06, .02), { ...mount(isFront, s * .36, .59, out + .02), tint: BLACK })
  }
}

// The roof: rings drawn in from the gutter and raised, so the shoulders are round all the way about, with the rain
// gutter at its foot and two ventilator hatches on top.
function roof(b: Bag, p: BusPaints) {
  const base = gutterRing(), xs = base.map(q => q[0]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, hx = (Math.max(...xs) - Math.min(...xs)) / 2
  const ring = (inset: number, rise: number, squeeze = 1): XYZ[] => base.map(([x, , z]) => [cx + (x - cx) * (1 - inset / hx), GUTTER + rise, z * (1 - inset / TOPW) * squeeze])
  const rings = cuts(0, Math.PI / 2, 6).map(a => ring(.3 * (1 - Math.cos(a)), ROOF * Math.sin(a)))
  rings.push(ring(.3, ROOF + .02, .5), ring(.3, ROOF + .027, 0))
  skin(b, p, faced(loft(rings, roofPx)))
  b.put(p.body, faced(loft([gutterRing(0, GUTTER - .018), gutterRing(.016, GUTTER - .012), gutterRing(.016, GUTTER + .008), gutterRing(.002, GUTTER + .016)], redPx)), { fixedUV: true })
  for (const x of [-.95, 1.25]) {
    b.put(p.trim, soft(.56, .06, .56, .02), { at: [x, GUTTER + ROOF + .045, 0], tint: RED })
    b.box(p.trim, x, GUTTER + ROOF + .012, 0, .5, .03, .5, '#3a2a26')
  }
}

export function coachwork(b: Bag, p: BusPaints) {
  sides(b, p); door(b, p); nose(b, p); tail(b, p); roof(b, p)
  bumper(b, p, true); bumper(b, p, false)
}
