import * as T from 'three'
import { Bag, random, type Rect, type XYZ } from './lot-9-kit'
import { fabric, sign, stain, type Paints } from './lot-9-paint'

// The body of the corner building: party wall, back wall, the long east wall on Tung Tsing Road with its windows,
// pipes and stains, and the roof. Window positions, the roof shed and the tank are invented: no record gives this
// building's side. The lot faces -z; the east wall faces +x.
export const lot = { w: 3.1, deep: 8, ground: 3.2, storey: 2.72, floors: 8, pier: .28, wall: .2 }
export const topOf = lot.ground + lot.floors * lot.storey
export const WALL = '#b6ad97', TRIM = '#a39b88', IRON = '#4a4b46', RUST = '#8a5a3c'
const AT = 1024, EAST = lot.w - .015

type Hole = { s0: number, s1: number, y0: number, y1: number }
// The solid pieces of a wall strip around its holes. Holes must not overlap along the wall.
export function solids(s0: number, s1: number, y0: number, y1: number, holes: Hole[]) {
  const out: [number, number, number, number][] = []
  let s = s0
  for (const h of [...holes].sort((a, b) => a.s0 - b.s0)) {
    if (h.s0 > s) out.push([s, h.s0, y0, y1])
    if (h.y0 > y0) out.push([h.s0, h.s1, y0, h.y0])
    if (h.y1 < y1) out.push([h.s0, h.s1, h.y1, y1])
    s = h.s1
  }
  if (s < s1) out.push([s, s1, y0, y1])
  return out
}

// A stain panel on a wall. `turn` faces it: Math.PI for the street front, -Math.PI / 2 * -1 for the east wall.
export function mark(b: Bag, p: Paints, rect: Rect, at: XYZ, w: number, h: number, turnY: number, tint = '#ffffff') {
  b.panel(p.stains, rect, AT, w, h, { at, turn: [0, turnY, 0], tint })
}

// A corrugated sheet in the xy plane, the ribs running up and down.
export function corrugated(w: number, h: number) {
  const waves = Math.round(w / .076), geo = new T.PlaneGeometry(w, h, waves * 4, 1), at = geo.getAttribute('position')
  for (let i = 0; i < at.count; i++) at.setZ(i, Math.sin((at.getX(i) / w + .5) * waves * Math.PI * 2) * .009)
  geo.computeVertexNormals()
  return geo
}

type Fit = { cols?: number, rows?: number, hood?: boolean, cage?: boolean, cooler?: boolean, frame?: string, open?: boolean }
// A steel window set in a hole: frame and glazing bars back in the reveal, a sill, and what tenants added outside.
// Built in a frame whose origin is the middle of the hole on the outer wall face, looking out along -z.
export function windowFit(b: Bag, p: Paints, w: number, h: number, fit: Fit = {}) {
  const { cols = 2, rows = 2, frame = '#5f6f66' } = fit, back = .07
  b.box(p.glass, 0, 0, back + .012, w, h, .006)
  for (const s of [-1, 1]) { b.box(p.metal, s * (w / 2 - .016), 0, back, .032, h, .03, frame); b.box(p.metal, 0, s * (h / 2 - .016), back, w, .032, .03, frame) }
  for (let i = 1; i < cols; i++) b.box(p.metal, -w / 2 + i * w / cols, 0, back - .001, .022, h - .06, .026, frame)
  for (let i = 1; i < rows; i++) b.box(p.metal, 0, -h / 2 + i * h / rows, back - .002, w - .06, .018, .024, frame)
  // One casement stands open, hinged at its outer edge.
  if (fit.open) b.within([w / 2 - .02, 0, back - .01], 0, () => {
    const leaf = w / cols - .03
    b.box(p.metal, -Math.cos(1.1) * leaf / 2, 0, -Math.sin(1.1) * leaf / 2, leaf, h - .07, .016, frame, [0, -1.1, 0])
  })
  b.box(p.render, 0, -h / 2 - .028, -.02, w + .12, .05, .14, TRIM)
  if (fit.hood) b.box(p.render, 0, h / 2 + .09, -.13, w + .24, .05, .34, TRIM)
  if (fit.cooler) {
    // A window cooler on two angle brackets, its grille to the street, the pane above it boarded.
    const cw = Math.min(.62, w - .06), y = -h / 2 + .21
    b.box(p.metal, 0, y, -.16, cw, .4, .5, '#b9b7a8')
    for (let i = 0; i < 9; i++) b.box(p.metal, 0, y - .15 + i * .037, -.414, cw - .06, .012, .01, '#6a6a60')
    b.box(p.metal, 0, y + .19, -.412, cw - .02, .016, .012, '#8a887c')
    for (const s of [-1, 1]) { b.box(p.metal, s * (cw / 2 - .04), y - .215, -.17, .03, .03, .46, RUST); b.rod(p.metal, [s * (cw / 2 - .04), y - .22, -.38], [s * (cw / 2 - .04), y - .5, 0], .008, RUST, 5) }
    b.box(p.wood, 0, y + .32, back - .02, w - .05, .22, .012, '#8f8468')
  }
  if (fit.cage) {
    // A cage of flat iron hooked on outside, somewhere to stand plants and dry cloths.
    const out = .34, tint = '#6d7f6a', top = h / 2 + .02, foot = -h / 2 - .06
    for (const y of [top, foot, (top + foot) / 2]) { b.box(p.metal, 0, y, -out, w + .1, .022, .008, tint); for (const s of [-1, 1]) b.box(p.metal, s * (w / 2 + .05), y, -out / 2, .008, .022, out, tint) }
    const n = Math.round(w / .1)
    for (let i = 0; i <= n; i++) b.box(p.metal, -w / 2 - .05 + i * (w + .1) / n, (top + foot) / 2, -out - .003, .012, top - foot, .005, tint)
    for (const s of [-1, 1]) for (let i = 1; i < 3; i++) b.box(p.metal, s * (w / 2 + .053), (top + foot) / 2, -i * out / 3, .005, top - foot, .012, tint)
    for (let i = 0; i < 7; i++) b.box(p.metal, 0, foot + .012, -.04 - i * out / 7.5, w + .1, .006, .018, tint)
    tins(b, p, [-w / 4, foot + .02, -.2], 2, Math.round(w * 31))
  }
}

// Plants in old tins and a clay pot, in a row along x.
export function tins(b: Bag, p: Paints, at: XYZ, count: number, seed: number) {
  const r = random(seed)
  for (let i = 0; i < count; i++) {
    const x = at[0] + i * .24 + (r() - .5) * .05, size = .07 + r() * .04, clay = r() < .4
    b.put(p.metal, new T.CylinderGeometry(size, size * (clay ? .7 : 1), size * 1.9, 10), { at: [x, at[1] + size * .95, at[2]], tint: clay ? '#9a5a3c' : ['#8a8f8a', '#a3261d', '#c7a03a'][Math.floor(r() * 3)] })
    // Leaves: two crossed cut-out cards.
    const high = size * (3 + r() * 2.5), kind = fabric.plants[Math.floor(r() * 3)], tint = ['#5f8a3c', '#6f9a46', '#4f7a36', '#7da04a'][Math.floor(r() * 4)], turn = r() * 3
    for (const t of [0, Math.PI / 2]) b.panel(p.cloth, kind, AT, high, high, { at: [x, at[1] + size * 1.8 + high / 2, at[2]], turn: [0, turn + t, 0], tint })
  }
}

// The east wall, one storey at a time, with its windows; then the pipes, bands and stains that run its height.
function eastWall(b: Bag, p: Paints) {
  const r = random(1989), turn = -Math.PI / 2, face = (z: number, y: number, fn: () => void) => b.within([EAST, y, z], turn, fn)
  const strip = (y0: number, y1: number, holes: Hole[]) => {
    for (const [s0, s1, a, c] of solids(lot.pier + .02, lot.deep, y0, y1, holes)) b.box(p.render, EAST - lot.wall / 2, (a + c) / 2, (s0 + s1) / 2, lot.wall, c - a, s1 - s0, WALL)
  }
  // Ground floor: a serving hatch closed by a roller shutter, and the stair door with its gate.
  strip(0, lot.ground, [{ s0: .75, s1: 2.15, y0: .95, y1: 2.45 }, { s0: 5.3, s1: 6.2, y0: 0, y1: 2.25 }])
  face(1.45, 1.7, () => {
    for (let i = 0; i < 19; i++) { b.box(p.metal, 0, -.72 + i * .08, .1, 1.4, .05, .024, '#7d8a8c'); b.box(p.metal, 0, -.72 + i * .08, .088, 1.4, .026, .012, '#8b979a') }
    b.box(p.metal, 0, 0, .13, 1.4, 1.5, .01, '#566062'); b.box(p.metal, 0, -.73, .09, 1.4, .05, .04, '#3f4444'); b.box(p.render, 0, -.78, -.02, 1.5, .06, .16, TRIM)
    mark(b, p, stain.rust, [0, -.4, .085], 1.3, .7, Math.PI)
  })
  face(5.75, 1.125, () => {
    b.box(p.glass, 0, 0, .19, .9, 2.25, .01, '#15171a')
    // Folding gate of flat bars with a lattice between, half drawn across.
    for (let i = 0; i < 6; i++) { b.box(p.metal, -.42 + i * .09, 0, .06, .012, 2.2, .02, '#3b3f3a'); if (i) b.box(p.metal, -.465 + i * .09, 0, .06, .008, 1.2, .008, '#3b3f3a', [0, 0, i % 2 ? .075 : -.075]) }
    for (const y of [-1.08, 1.08]) b.box(p.metal, 0, y, .06, .9, .03, .03, '#3b3f3a')
    b.box(p.render, 0, -1.08, -.06, 1.0, .09, .22, '#8a8577')
    // Letter boxes and a number plate beside the door.
    for (let i = 0; i < 6; i++) b.box(p.metal, .68 + (i % 2) * .2, .5 - Math.floor(i / 2) * .16, -.035, .18, .14, .07, ['#6d7f6a', '#8a8f8a', '#7a4a3a'][i % 3])
    b.panel(p.signs, sign.bills, AT, .42, .5, { at: [-.85, .35, -.004], turn: [0, Math.PI, 0] })
    b.box(p.metal, 0, 1.36, -.012, .3, .14, .008, '#1e3f7a'); b.put(p.metal, new T.SphereGeometry(.05, 10, 8), { at: [0, 1.62, -.1], tint: '#e9e2c8' }); b.box(p.metal, 0, 1.66, -.05, .05, .05, .1, IRON)
  })
  // Upper storeys. Every floor has a living room window; most have a small one further back.
  for (let i = 0; i < lot.floors; i++) {
    const y0 = lot.ground + i * lot.storey, big = { s0: 1.95 + (i % 3) * .08, s1: 2.95 + (i % 3) * .08, y0: y0 + .95, y1: y0 + 2.1 }
    const small = r() < .8 ? { s0: 5.0, s1: 5.55, y0: y0 + 1.45, y1: y0 + 2.05 } : undefined, mid = r() < .5 ? { s0: 3.6, s1: 4.4, y0: y0 + 1.0, y1: y0 + 2.1 } : undefined
    strip(y0, y0 + lot.storey, [big, ...(mid ? [mid] : []), ...(small ? [small] : [])])
    const kind = r()
    face((big.s0 + big.s1) / 2, y0 + 1.525, () => windowFit(b, p, 1.0, 1.15, { cols: 3, rows: 2, hood: i % 2 === 0, cage: kind < .4, cooler: kind > .72, open: kind > .4 && kind < .6, frame: ['#5f6f66', '#7a8288', '#6a5a48'][i % 3] }))
    if (mid) face(4.0, y0 + 1.55, () => windowFit(b, p, .8, 1.1, { cols: 2, rows: 2, cooler: r() < .3, open: r() < .4, frame: '#5f6f66' }))
    if (small) face(5.275, y0 + 1.75, () => windowFit(b, p, .55, .6, { cols: 1, rows: 3, frame: '#7a8288' }))
    // The floor slab shows as a band standing a little proud, with soot under it and streaks below each sill.
    b.box(p.render, EAST + .012, y0 - .07, (lot.pier + lot.deep) / 2 + .01, .03, .16, lot.deep - lot.pier - .03, TRIM)
    mark(b, p, stain.streaks, [EAST + .004, y0 + .35, (big.s0 + big.s1) / 2], 1.15, 1.15, -turn)
    if (small) mark(b, p, r() < .5 ? stain.lime : stain.streaksB, [EAST + .004, y0 + .78, 5.28], .7, 1.3, -turn)
    if (mid) mark(b, p, stain.streaksB, [EAST + .004, y0 + .3, 4.0], .95, 1.3, -turn)
    mark(b, p, stain.streaks, [EAST + .031, y0 - .9, 6.3 - (i % 2) * 4.6 + r() * .5], 2.2, 1.5, -turn, '#cfcfcf')
    if (r() < .6) mark(b, p, r() < .5 ? stain.damp : stain.lime, [EAST + .005, y0 + .4 + r() * 1.8, 6.2 + r() * .7], 1.3 + r() * .7, 1.2 + r(), -turn)
  }
  // The soil stack with a branch at every floor, and a bunch of water pipes clipped to the wall.
  const px = EAST + .075
  b.rod(p.metal, [px, .0, .62], [px, topOf + .6, .62], .055, '#5a5650', 10)
  for (let i = 0; i <= lot.floors; i++) {
    const y = lot.ground + i * lot.storey
    if (i < lot.floors) { b.rod(p.metal, [px, y + .32, .62], [px, y + .32, .62 + .5], .04, '#5a5650', 8); b.rod(p.metal, [px, y + .32, 1.12], [EAST - .05, y + .32, 1.12], .04, '#5a5650', 8) }
    b.rod(p.metal, [px, y - .3, .62], [px, y - .22, .62], .066, '#4a4640', 10)
    b.box(p.metal, EAST + .02, y - .26, .62, .04, .03, .16, RUST)
  }
  mark(b, p, stain.rust, [EAST + .005, 1.6, .64], .6, 3.2, -turn); mark(b, p, stain.moss, [EAST + .005, .5, .9], 1.4, 1.0, -turn)
  for (const [z, rad, tint] of [[6.9, .018, '#7a8a8c'], [6.97, .013, '#9a6a4a'], [7.03, .013, '#8a8f8a'], [7.12, .022, '#6a6a64']] as const) {
    b.rod(p.metal, [EAST + .03, .1, z], [EAST + .03, topOf - 1 - z % 1 * 3, z], rad, tint, 6)
  }
  for (let y = 1.2; y < topOf - 2; y += 1.9) b.box(p.metal, EAST + .008, y, 7.0, .012, .03, .34, RUST)
  mark(b, p, stain.rust, [EAST + .004, topOf / 2, 7.0], .7, topOf * .7, -turn, '#bbbbbb')
  // Grime where the wall meets the pavement, splashed up by rain and traffic.
  for (let i = 0; i < 4; i++) mark(b, p, stain.foot, [EAST + .006, .45, lot.pier + .96 + i * 1.93], 1.95, .9, -turn)
  for (let z = 1.6; z < lot.deep - 1.5; z += 2.6) mark(b, p, stain.moss, [EAST + .007, .32, z], 2.4, .64, -turn)
}

// A fishbone television aerial on a pole.
function aerial(b: Bag, p: Paints, at: XYZ, high: number, turn: number) {
  b.within(at, turn, () => {
    b.rod(p.metal, [0, 0, 0], [0, high, 0], .016, '#8a8c88', 6)
    b.rod(p.metal, [-.75, high - .08, 0], [.55, high - .08, 0], .009, '#b2b4ae', 5)
    for (let i = 0; i < 9; i++) { const x = -.7 + i * .15, half = .3 - i * .018; b.rod(p.metal, [x, high - .08, -half], [x, high - .08, half], .005, '#b2b4ae', 4) }
    b.rod(p.metal, [0, high * .55, 0], [.5, 0, .4], .004, RUST, 4); b.rod(p.metal, [0, high * .55, 0], [-.4, 0, -.5], .004, RUST, 4)
  })
}

// Roof: parapet, a sheet-iron shed, a riveted water tank on a stand, aerials and a line of washing.
function roof(b: Bag, p: Paints) {
  const y = topOf, high = .95
  b.box(p.render, lot.w / 2, y - .08, lot.deep / 2 + .1, lot.w - .05, .16, lot.deep - .25, '#8f897a')
  // Parapet along the street and round the corner, with a coping that throws rain clear of the wall.
  b.box(p.render, lot.w / 2, y + high / 2, .16, lot.w - .575, high, .14, WALL)
  b.box(p.render, EAST - .07, y + high / 2, lot.deep / 2 + .15, .14, high, lot.deep - .32, WALL)
  b.box(p.render, .075, y + high / 2, lot.deep / 2 + .15, .14, high, lot.deep - .32, WALL)
  b.box(p.render, lot.w / 2, y + high / 2, lot.deep - .075, lot.w - .32, high, .14, WALL)
  b.box(p.render, lot.w / 2, y + high + .03, .15, lot.w + .06, .06, .26, TRIM)
  b.box(p.render, EAST - .06, y + high + .029, lot.deep / 2 + .16, .25, .058, lot.deep - .3, TRIM)
  mark(b, p, stain.streaks, [lot.w / 2, y + high - .5, .088], lot.w - .7, 1.0, Math.PI)
  for (let z = 1.2; z < lot.deep - 1; z += 2.2) mark(b, p, z % 2 > 1 ? stain.lime : stain.streaks, [EAST + .002, y + high - .7, z + .2], 2.1, 1.5, Math.PI / 2)
  // Shed of corrugated iron on a timber frame, with a tarpaulin down one side.
  b.within([1.15, y, 2.3], 0, () => {
    for (const [x, z] of [[-.85, -.9], [.85, -.9], [-.85, .9], [.85, .9]]) b.box(p.wood, x, 1.05, z, .06, 2.1, .06, '#5a4630')
    b.put(p.metal, corrugated(1.9, 2.0), { at: [0, 1.1, -.93], tint: '#8f8a7c', turn: [0, Math.PI, 0] })
    b.put(p.metal, corrugated(1.85, 2.0), { at: [.93, 1.1, 0], tint: '#96705a', turn: [0, Math.PI / 2, 0] })
    b.put(p.metal, corrugated(2.2, 2.3), { at: [0, 2.2, -.05], tint: '#7a6a5a', turn: [-Math.PI / 2 + .1, 0, 0] })
    b.panel(p.cloth, fabric.tarp, AT, 1.8, 1.9, { at: [-.9, 1.1, 0], turn: [0, -Math.PI / 2, 0], tint: '#5a7a9a' }, [10, 4], (u, v, q) => { q.z += Math.sin(u * 14) * .03 * v })
    mark(b, p, stain.rust, [0, 1.3, -.945], 1.8, 1.6, Math.PI)
  })
  // Water tank of riveted steel plates on concrete bearers.
  b.within([2.25, y, 1.3], 0, () => {
    for (const z of [-.4, .4]) b.box(p.render, 0, .15, z, 1.2, .3, .2, '#8f897a')
    b.box(p.metal, 0, .92, 0, 1.2, 1.24, 1.1, '#7d7468')
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { b.box(p.metal, -.4 + i * .4, .92, s * .556, .04, 1.24, .012, '#6a6258'); b.box(p.metal, s * .606, .92, -.36 + i * .36, .012, 1.24, .04, '#6a6258') }
    for (const s of [-1, 1]) { b.box(p.metal, 0, .92 + s * .3, -.556, 1.2, .04, .012, '#6a6258') }
    b.box(p.metal, 0, 1.56, 0, 1.26, .04, 1.16, '#6a6258'); b.box(p.metal, .3, 1.6, .2, .4, .04, .4, '#5a544c')
    b.rod(p.metal, [.5, .5, -.6], [.5, -.2, -.6], .02, '#7a8a8c', 6); b.rod(p.metal, [.5, .5, -.55], [.5, .5, -.62], .02, '#7a8a8c', 6)
    mark(b, p, stain.rust, [0, .9, -.564], 1.15, 1.2, Math.PI)
  })
  aerial(b, p, [1.1, y + high, .3], 2.6, 1.4); aerial(b, p, [2.6, y + high, 3.4], 3.3, 1.9); aerial(b, p, [1.3, y + 2.2, 2.6], 1.9, 2.8); aerial(b, p, [1.2, y + high, 5.5], 2.2, 1.7)
}

export function shell(b: Bag, p: Paints) {
  // Party wall toward lot 8 and the back wall: blank render, seen only where the neighbours are lower.
  b.box(p.render, .105, topOf / 2, (lot.deep + lot.pier) / 2, lot.wall - .01, topOf, lot.deep - lot.pier, '#a39d8c')
  b.box(p.render, lot.w / 2, topOf / 2, lot.deep - .1, lot.w - .43, topOf, .19, '#a39d8c')
  for (let y = 3; y < topOf; y += 4.2) mark(b, p, y % 3 > 1.5 ? stain.streaksB : stain.streaks, [.002, y, 2 + (y * 1.7) % 4.5], 2.6, 3.4, -Math.PI / 2)
  eastWall(b, p)
  roof(b, p)
}
