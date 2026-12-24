import * as T from 'three'
import { Bins, rectUV, seeded, type Rect, type V3 } from './lot-5-kit'
import { GLASS, HARD, LEAF, RENDER_TILE, STAIN, WASH, type Surfaces } from './lot-5-surfaces'

// Parts of a Walled City street front that any Fable lot can use: the wall with real openings, steel windows,
// pipes, cables, window coolers, washing and rooftop aerials. All take the bins and the shared materials first.
// Metres; x along the front, y up, the wall face on z 0 and the street toward -z.

export type Opening = { x0: number, x1: number, y0: number, y1: number }
export const WALL_THICK = .17

// A stain card laid just proud of a surface that faces the street, hung from its top edge.
export function stain(b: Bins, s: Surfaces, rect: Rect, x: number, top: number, w: number, h: number, tint = '#ffffff', z = -.004) {
  b.card(s.stain, rect, [x, top - h / 2, z], w, h, tint)
}

// One storey's front wall as solid pieces round its openings, so every window has a true reveal.
export function wallFront(b: Bins, s: Surfaces, x0: number, x1: number, y0: number, y1: number, openings: Opening[], tint: string, z0 = 0, thick = WALL_THICK) {
  const holes = [...openings].sort((a, c) => a.x0 - c.x0)
  if (!holes.length) return b.slab(s.render, x0, x1, y0, y1, z0, z0 + thick, RENDER_TILE, tint)
  const low = Math.min(...holes.map(h => h.y0)), high = Math.max(...holes.map(h => h.y1))
  if (low > y0) b.slab(s.render, x0, x1, y0, low, z0, z0 + thick, RENDER_TILE, tint)
  if (high < y1) b.slab(s.render, x0, x1, high, y1, z0, z0 + thick, RENDER_TILE, tint)
  let x = x0
  for (const hole of holes) {
    if (hole.x0 > x) b.slab(s.render, x, hole.x0, low, high, z0, z0 + thick, RENDER_TILE, tint)
    if (hole.y0 > low) b.slab(s.render, hole.x0, hole.x1, low, hole.y0, z0, z0 + thick, RENDER_TILE, tint)
    if (hole.y1 < high) b.slab(s.render, hole.x0, hole.x1, hole.y1, high, z0, z0 + thick, RENDER_TILE, tint)
    x = hole.x1
  }
  if (x < x1) b.slab(s.render, x, x1, low, high, z0, z0 + thick, RENDER_TILE, tint)
}

export type WindowSpec = Opening & {
  // Side-by-side lights, each a casement under a top-hung fanlight.
  lights: number
  frame: string
  glass: Rect
  // Which casement stands open, and how far (radians).
  open?: number
  swing?: number
  hood?: 'slab' | 'sheet'
  seed?: number
}

// A steel window of the 1950s and 60s: thin rolled sections, small panes, a concrete sill, set back in its reveal.
export function steelWindow(b: Bins, s: Surfaces, w: WindowSpec, wallTint: string) {
  const { x0, x1, y0, y1, lights, frame } = w, wide = x1 - x0, high = y1 - y0, r = seeded((w.seed ?? 1) * 131 + 7)
  const zf = .085, bar = .034, thin = .016, deep = .03
  const steel = (ax: number, bx: number, ay: number, by: number, z = zf, d = deep) => b.slab(s.hard, ax, bx, ay, by, z, z + d, HARD.paint, frame)
  // The room behind the glass, then the glass itself a little inside the frame's face.
  b.card(s.glass, w.glass, [(x0 + x1) / 2, (y0 + y1) / 2, zf + .018], wide, high, '#ffffff')
  steel(x0, x1, y0, y0 + bar); steel(x0, x1, y1 - bar, y1)
  steel(x0, x0 + bar, y0 + bar, y1 - bar); steel(x1 - bar, x1, y0 + bar, y1 - bar)
  const transom = y0 + high * .7, lightWide = (wide - bar * 2) / lights
  steel(x0 + bar, x1 - bar, transom - bar / 2, transom + bar / 2)
  for (let i = 0; i < lights; i++) {
    const lx = x0 + bar + i * lightWide
    if (i) steel(lx - bar / 2, lx + bar / 2, y0 + bar, y1 - bar)
    // Glazing bars: one upright in the fanlight, a cross in the casement.
    steel(lx + lightWide / 2 - thin / 2, lx + lightWide / 2 + thin / 2, transom + bar / 2, y1 - bar, zf + .004, deep - .008)
    if (i === w.open) openCasement(b, s, w, lx, lightWide, y0 + bar, transom - bar / 2, i >= lights / 2, w.swing ?? .9)
    else {
      steel(lx + lightWide / 2 - thin / 2, lx + lightWide / 2 + thin / 2, y0 + bar, transom - bar / 2, zf + .004, deep - .008)
      for (const part of [1 / 3, 2 / 3]) { const y = y0 + bar + (transom - y0 - bar * 1.5) * part; steel(lx + bar / 2, lx + lightWide - bar / 2, y - thin / 2, y + thin / 2, zf + .004, deep - .008) }
      // The casement's handle and stay.
      b.box(s.hard, [lx + lightWide * (i >= lights / 2 ? .12 : .88), y0 + high * .34, zf - .012], [.014, .09, .02], HARD.brass, '#8a7a56')
    }
  }
  // Sill: a cement slab standing out of the wall with a drip edge, and the stain that falls from its ends.
  b.slab(s.render, x0 - .06, x1 + .06, y0 - .07, y0 - .002, -.075, zf + .03, RENDER_TILE, shade(wallTint, .92))
  b.slab(s.render, x0 - .06, x1 + .06, y0 - .1, y0 - .07, -.075, -.045, RENDER_TILE, shade(wallTint, .8))
  stain(b, s, STAIN.streak[Math.floor(r() * 4)], x0 + .02 + r() * .1, y0 - .1, .3 + r() * .2, .9 + r() * .9, '#ffffff')
  stain(b, s, STAIN.streak[Math.floor(r() * 4)], x1 - .02 - r() * .1, y0 - .1, .3 + r() * .2, .8 + r() * 1.1, '#ffffff')
  if (r() < .5) stain(b, s, STAIN.tide, (x0 + x1) / 2, y0 - .1, wide + .1, .35, '#ffffff')
  // The reveal's own faces, lined a little inside the wall pieces and darker, so the depth reads in flat light.
  for (const x of [x0, x1 - .004]) b.slab(s.render, x, x + .004, y0, y1, .003, zf, RENDER_TILE, shade(wallTint, .6))
  b.slab(s.render, x0, x1, y1 - .004, y1, .003, zf, RENDER_TILE, shade(wallTint, .45))
  // Shade in the head of the reveal.
  b.card(s.stain, STAIN.shade, [(x0 + x1) / 2, y1 - .11, zf - .004], wide, .22, '#ffffff')
  if (w.hood === 'slab') {
    // A thin concrete eyebrow over the window.
    b.slab(s.render, x0 - .12, x1 + .12, y1 + .08, y1 + .14, -.34, 0, RENDER_TILE, shade(wallTint, .9))
    stain(b, s, STAIN.tide, (x0 + x1) / 2, y1 + .14, wide + .24, .2, '#ffffff', -.343)
    b.card(s.stain, STAIN.shade, [(x0 + x1) / 2, y1 - .02, -.004], wide + .24, .2, '#ffffff')
  }
  if (w.hood === 'sheet') {
    // A hood of corrugated sheet on two angle brackets, sloping to the street.
    const cx = (x0 + x1) / 2, top = y1 + .3
    tinSheet(b, s, [cx, top - .1, -.26], wide + .3, .6, -.36, ['#b9c4b4', '#c9c2ae', '#a9b0b6'][Math.floor(r() * 3)])
    for (const x of [x0 + .05, x1 - .05]) {
      b.rod(s.hard, [x, top - .02, 0], [x, top - .2, -.5], .009, HARD.rust)
      b.rod(s.hard, [x, top - .34, 0], [x, top - .19, -.46], .009, HARD.rust)
    }
    stain(b, s, STAIN.rust[Math.floor(r() * 2)], x0 + .05, top - .34, .22, .8)
  }
}

// One casement swung out on its side hinges, with its own glass.
function openCasement(b: Bins, s: Surfaces, w: WindowSpec, lx: number, wide: number, y0: number, y1: number, hingeRight: boolean, angle: number) {
  const side = hingeRight ? -1 : 1, hinge = hingeRight ? lx + wide : lx, turn = side * angle, z = .095
  const place = (along: number, y: number): V3 => [hinge + side * Math.cos(angle) * along, y, z - Math.sin(angle) * along]
  const part = (along: number, y: number, sx: number, sy: number) => b.box(s.hard, place(along, y), [sx, sy, .022], HARD.paint, w.frame, [0, turn, 0])
  const high = y1 - y0, mid = (y0 + y1) / 2
  part(.012, mid, .024, high); part(wide - .012, mid, .024, high)
  part(wide / 2, y0 + .012, wide, .024); part(wide / 2, y1 - .012, wide, .024)
  part(wide / 2, mid, .014, high)
  for (const t of [1 / 3, 2 / 3]) part(wide / 2, y0 + high * t, wide, .014)
  b.plate(s.glass, GLASS.dark, place(wide / 2, mid), [wide - .03, high - .03, .004], '#ffffff', [0, turn, 0], true)
  // The stay bar that holds it open.
  b.rod(s.hard, [hinge + side * wide * .5, y0 + .02, .09], place(wide * .55, y0 + .02), .004, HARD.steel)
}

// Darken or lighten a tint.
export function shade(tint: string, by: number) {
  return '#' + new T.Color(tint).multiplyScalar(by).getHexString()
}

// A window cooler pushed through the wall: the back of the unit hangs over the street on a rusting bracket.
export function cooler(b: Bins, s: Surfaces, x: number, y: number, seed: number, wide = .6) {
  const r = seeded(seed * 53), body = ['#d6d0bc', '#c9c7bb', '#bcb6a2', '#cfc5a6'][seed % 4], high = wide * .66, out = .34 + r() * .1
  b.slab(s.hard, x - wide / 2, x + wide / 2, y, y + high, -out, .1, HARD.paint, body)
  // Condenser grille to the street and louvres along both sides.
  b.card(s.hard, HARD.louvre, [x, y + high / 2, -out - .003], wide - .05, high - .06, body)
  b.card(s.hard, HARD.louvre, [x - wide / 2 - .003, y + high / 2, -out * .55], out * .6, high - .12, shade(body, .9), [0, Math.PI / 2, 0])
  b.card(s.hard, HARD.louvre, [x + wide / 2 + .003, y + high / 2, -out * .55], out * .6, high - .12, shade(body, .9), [0, -Math.PI / 2, 0])
  // Angle-iron shelf and struts.
  for (const side of [-1, 1]) {
    const bx = x + side * (wide / 2 - .04)
    b.box(s.hard, [bx, y - .012, -out / 2], [.03, .024, out], HARD.rust)
    b.rod(s.hard, [bx, y - .3, 0], [bx, y - .02, -out + .03], .008, HARD.rust)
  }
  // The drain hose and what years of dripping leave on the wall.
  b.tube(s.hard, [[x + wide * .3, y + .02, -out + .05], [x + wide * .34, y - .1, -out * .7], [x + wide * .3, y - .3, -.03], [x + wide * .32, y - .75, -.02]], .008, HARD.steel, '#8d8a7c', 4)
  stain(b, s, STAIN.rust[seed % 2], x - wide * .3, y - .28, .26, 1.1 + r() * .6)
  stain(b, s, STAIN.streak[seed % 4], x + wide * .3, y - .2, .34, 1.5 + r())
  b.card(s.stain, STAIN.shade, [x, y - .1, -.004], wide, .22)
}

// A cast-iron stack down the front: socketed lengths, holderbats into the wall, rust weeping from each joint.
// Stains keep within 0..`wide` so none hangs in the air past the lot's edge.
export function stack(b: Bins, s: Surfaces, x: number, y0: number, y1: number, radius: number, tint: string, seed: number, z = -.085, wide = 3.1) {
  const r = seeded(seed * 17 + 3), length = 1.83
  for (let y = y0, i = 0; y < y1; y += length, i++) {
    const top = Math.min(y + length, y1)
    b.rod(s.hard, [x, y, z], [x, top, z], radius, r() < .3 ? HARD.rust : HARD.paint, tint, 10)
    // The socket at the head of each length, and its bat.
    b.rod(s.hard, [x, top - .11, z], [x, top, z], radius * 1.28, HARD.paint, shade(tint, .85), 10, true)
    b.box(s.hard, [x, top - .2, z / 2 + .01], [radius * 2.6, .028, Math.abs(z) + .02], HARD.rust)
    const spread = .2 + r() * .14
    if (r() < .6) stain(b, s, STAIN.rust[i % 2], Math.min(wide - spread / 2, Math.max(spread / 2, x + (r() - .5) * .06)), top - .2, spread, .7 + r() * .8)
  }
}

// A branch from a stack into the wall at a given height, with its bend.
export function branch(b: Bins, s: Surfaces, x: number, y: number, toX: number, radius: number, tint: string, z = -.085) {
  const dir = Math.sign(toX - x)
  b.tube(s.hard, [[x, y - .16, z], [x + dir * .05, y - .05, z], [x + dir * .16, y, z], [toX - dir * .08, y + .015, z], [toX, y + .02, z + .03], [toX + dir * .02, y + .02, .03]], radius, HARD.paint, tint, 8, 18)
  stain(b, s, STAIN.streak[2], toX, y, .2, .7)
}

// Loose cables down or across the front. Each is drawn through a few wandering points and sags between its clips.
export function cable(b: Bins, s: Surfaces, from: V3, to: V3, sag: number, seed: number, radius = .006, tint = '#2a2926') {
  const r = seeded(seed * 29 + 11), points: V3[] = [], steps = Math.max(3, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 1.1))
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, hang = Math.sin(t * Math.PI) * sag, edge = i > 0 && i < steps ? 1 : 0
    points.push([from[0] + (to[0] - from[0]) * t + (r() - .5) * .05 * edge, from[1] + (to[1] - from[1]) * t - hang + (r() - .5) * .03 * edge, from[2] + (to[2] - from[2]) * t - Math.abs(hang) * .25 - r() * .012 * edge])
  }
  b.tube(s.hard, points, radius, HARD.steel, tint, 4, steps * 3)
}

// A bundle of aerial leads and mains run down the wall from the roof, clipped now and then, some turning off into
// windows on the way.
export function cableDrop(b: Bins, s: Surfaces, x: number, top: number, bottom: number, count: number, seed: number) {
  const r = seeded(seed * 71 + 5)
  for (let i = 0; i < count; i++) {
    const cx = x + i * .016 + (r() - .5) * .01, end = i < 2 ? bottom : top - (top - bottom) * (.25 + r() * .75), points: V3[] = []
    for (let y = top; y > end; y -= 1.3 + r() * .5) points.push([cx + (r() - .5) * .035, y, -.012 - r() * .02 - (i % 3) * .008])
    points.push([cx + (r() - .5) * .03, end, -.014])
    // Most leads end by turning into a window reveal.
    if (i >= 2) points.push([cx + (r() < .5 ? -1 : 1) * (.15 + r() * .5), end - .12 - r() * .2, -.02], [cx + (r() - .5), end - .16, .04])
    if (points.length > 2) b.tube(s.hard, points, .0045 + (i % 3) * .0012, HARD.steel, ['#2a2926', '#3b3a36', '#59564c', '#1e1d1b'][i % 4], 4, points.length * 3)
  }
  for (let y = top - .6; y > bottom; y -= 2.4 + r()) b.box(s.hard, [x + count * .008, y, -.018], [count * .018 + .03, .02, .03], HARD.galv)
}

const garments = Object.values(WASH)
// Washing on a bamboo pole. 'out' poles are pushed out of a window at right angles to the wall; 'along' poles lie
// in two iron arms parallel to it. The pole runs through sleeves and legs, the Hong Kong way.
export function washPole(b: Bins, s: Surfaces, at: V3, length: number, way: 'out' | 'along', seed: number, hung = 3) {
  const r = seeded(seed * 37 + 1), [x, y, z] = at
  const tip: V3 = way === 'out' ? [x + (r() - .5) * .16, y + .07 + r() * .08, z - length] : [x + length, y + (r() - .5) * .03, z]
  b.rod(s.hard, at, tip, .017, HARD.bamboo, '#ffffff', 7, true, .013)
  for (let i = 0; i < hung; i++) {
    const t = (i + .7 + r() * .3) / (hung + .7), wide = .46 + r() * .22, high = wide * (.95 + r() * .35)
    const rect = garments[Math.floor(r() * garments.length)], tint = ['#ffffff', '#f2ead8', '#dfe6ea', '#f0dcd6'][Math.floor(r() * 4)]
    const px = x + (tip[0] - x) * t, py = y + (tip[1] - y) * t - high / 2 + .035, pz = z + (tip[2] - z) * t
    const yaw = way === 'out' ? Math.PI / 2 + (r() - .5) * .12 : (r() - .5) * .1
    // A garment has a front and a back with air between them, and both hang in folds that deepen toward the hem,
    // so it has body when seen edge on. The wind leans the whole thing a little off the plumb.
    const phase = r() * 6, lean = (r() - .5) * .16, deep = .022 + r() * .02
    const hang = (face: number) => (geo: T.PlaneGeometry) => {
      const p = geo.attributes.position
      for (let k = 0; k < p.count; k++) {
        const u = p.getX(k) / wide, down = Math.max(0, .5 - p.getY(k) / high)
        const folds = Math.sin(u * 9 + phase) * .034 * Math.pow(down, 1.2) + Math.sin(u * 4 + phase * 2 + face) * .02 * down
        const apart = (.007 + deep * Math.cos(u * Math.PI) * (.35 + .65 * down)) * face
        p.setZ(k, folds + apart + lean * down * high)
      }
    }
    // Folds run down the cloth, so it needs its eight columns but only four rows.
    b.card(s.wash, rect, [px, py, pz], wide, high, tint, [0, yaw, 0], hang(1), 4)
    b.card(s.wash, rect, [px, py, pz], wide, high, shade(tint, .86), [0, yaw, 0], hang(-1), 4)
  }
}

// Two iron arms out of the wall carrying poles parallel to the front.
// `z0` is the face they are fixed to: the wall, or a balcony rail further out.
export function washRack(b: Bins, s: Surfaces, x0: number, x1: number, y: number, reach: number, seed: number, poles = 2, z0 = 0) {
  for (const x of [x0 + .08, x1 - .08]) {
    b.box(s.hard, [x, y, z0 - reach / 2], [.03, .03, reach], HARD.rust)
    b.rod(s.hard, [x, y - .32, z0], [x, y - .02, z0 - reach * .8], .008, HARD.rust)
    for (let i = 0; i <= poles; i++) b.box(s.hard, [x, y + .035, z0 - reach * (i + .5) / (poles + .5) - .03], [.012, .06, .012], HARD.rust)
  }
  for (let i = 0; i < poles; i++) washPole(b, s, [x0 - .12, y + .034, z0 - reach * (i + 1) / (poles + .5)], x1 - x0 + .24, 'along', seed + i * 3, i ? 3 : 2)
  if (z0) return
  stain(b, s, STAIN.rust[seed % 2], x0 + .08, y - .3, .2, .9)
  stain(b, s, STAIN.rust[(seed + 1) % 2], x1 - .08, y - .3, .2, .7)
}

// A television aerial of the time on a guyed pole: a long Yagi on top and a broad one for the low band beneath.
// The booms point along `yaw` (0 is -z, toward the street and the transmitter beyond).
export function aerialMast(b: Bins, s: Surfaces, at: V3, height: number, seed: number, yaw = 0) {
  const r = seeded(seed * 41 + 9), [x, y, z] = at
  b.rod(s.hard, at, [x, y + height, z], .019, HARD.galv, '#ffffff', 6, true)
  b.box(s.hard, [x, y + .03, z], [.16, .06, .16], HARD.concrete)
  const array = (ay: number, boom: number, count: number, span: number, turn: number) => {
    const dx = -Math.sin(turn), dz = -Math.cos(turn)
    b.rod(s.hard, [x - dx * boom * .35, ay, z - dz * boom * .35], [x + dx * boom * .65, ay, z + dz * boom * .65], .009, HARD.alloy, '#ffffff', 5, true)
    for (let i = 0; i < count; i++) {
      const along = -boom * .35 + i * boom / (count - 1), half = span / 2 * (1 - i * .05), droop = (r() - .5) * .04
      const cx = x + dx * along, cz = z + dz * along
      b.rod(s.hard, [cx - dz * half, ay + .012 + droop, cz + dx * half], [cx + dz * half, ay + .012 - droop, cz - dx * half], .0045, HARD.alloy, '#ffffff', 4)
    }
    b.box(s.hard, [x, ay, z], [.05, .07, .05], HARD.steel)
  }
  array(y + height - .08, 1.5, 9, .62, yaw + (r() - .5) * .5)
  array(y + height * .72, .8, 4, 1.25, yaw + (r() - .5) * 1.2)
  if (height > 3) array(y + height * .5, 1.1, 6, .8, yaw + 1.2 + r())
  // Guy wires to the roof and the lead trailing away.
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2 + r(), reach = height * .42
    b.rod(s.hard, [x, y + height * .62, z], [x + Math.cos(a) * reach, y, z + Math.abs(Math.sin(a)) * reach], .0025, HARD.steel, '#8d8d86', 3)
  }
  cable(b, s, [x, y + height - .1, z], [x + .03, y + .1, z + .02], .06, seed, .005)
}

// A corrugated sheet with real ribs, 76 mm apart, running down its slope. `pitch` tips it about x (negative falls
// toward the street). Both faces are modelled so it can be seen from below.
export function tinSheet(b: Bins, s: Surfaces, at: V3, wide: number, deep: number, pitch: number, tint: string, yaw = 0) {
  // The swatch is laid at true scale straight across the sheet and down it, turning back on itself at its edge.
  // (Laid face by face, as a box is, it broke into chevrons: the rolls face up and sideways by turns.)
  const fold = (t: number) => Math.abs(((t % 2) + 2) % 2 - 1), span = 250 / b.density
  for (const face of [1, -1]) {
    // One column to each half roll, crest and trough by turns: the same zigzag as four columns a roll would give.
    const cols = Math.max(4, Math.round(wide / .038)), geo = new T.PlaneGeometry(wide, deep, cols, 1)
    geo.rotateX(-face * Math.PI / 2)
    const p = geo.attributes.position, uv = geo.attributes.uv, rect = face > 0 ? HARD.galv : HARD.rust
    for (let i = 0; i < p.count; i++) {
      p.setY(i, (Math.round((p.getX(i) / wide + .5) * cols) % 2 ? .009 : -.009) - (face < 0 ? .0015 : 0))
      uv.setXY(i, ...rectUV(rect, fold((p.getX(i) + wide / 2) / span), fold((p.getZ(i) + deep / 2) / span)))
    }
    geo.computeVertexNormals()
    b.shape(s.hard, geo, null, face > 0 ? tint : shade(tint, .7), at, [pitch, yaw, 0])
  }
}

// Galvanised water pipes: each flat buys its own supply from the roof, so thin pipes crowd down the front, jog
// round the windows and turn in through the wall.
export function waterPipes(b: Bins, s: Surfaces, x: number, top: number, ends: [number, number][], seed: number) {
  const r = seeded(seed * 13 + 1), radius = .011
  ends.forEach(([y, toX], i) => {
    const px = x + i * .034, z = -.022 - (i % 2) * .004, tint = r() < .35 ? '#8a5a3a' : '#a9aba4', dir = Math.sign(toX - px) || 1
    b.rod(s.hard, [px, top, z], [px, y, z], radius, HARD.galv, tint, 6)
    b.rod(s.hard, [px, y, z], [toX, y + (r() - .5) * .02, z], radius, HARD.galv, tint, 6)
    b.rod(s.hard, [toX, y, z], [toX, y, .06], radius, HARD.galv, tint, 6)
    // Elbows and a union part way down.
    for (const [ex, ey] of [[px, y], [toX, y]]) b.box(s.hard, [ex, ey, z], [.034, .034, .034], HARD.rust)
    b.rod(s.hard, [px, (top + y) / 2 + r(), z], [px, (top + y) / 2 + r() + .05, z], radius * 1.6, HARD.galv, '#8a8c86', 6, true)
    if (r() < .4) stain(b, s, STAIN.rust[i % 2], toX - dir * .02, y, .13, .4 + r() * .5, '#d8cfc4')
  })
  for (let y = top - .5; y > ends[0][0]; y -= 2.72) b.box(s.hard, [x + ends.length * .017, y, -.012], [ends.length * .034 + .04, .022, .03], HARD.rust)
}

// A guard of flat iron bars standing out round a window, as most flats added; things are kept on its floor.
export function grille(b: Bins, s: Surfaces, w: Opening, tint: string, seed: number, reach = .3) {
  const r = seeded(seed * 23 + 3), x0 = w.x0 - .05, x1 = w.x1 + .05, y0 = w.y0 - .12, y1 = w.y1 + .04, bar = .018
  const iron = (ax: number, bx: number, ay: number, by: number, az: number, bz: number) => b.slab(s.hard, ax, bx, ay, by, az, bz, r() < .3 ? HARD.rust : HARD.paint, tint)
  for (const y of [y0, (y0 + y1) / 2, y1]) {
    iron(x0, x1, y - bar / 2, y + bar / 2, -reach - .004, -reach)
    for (const x of [x0, x1]) iron(x - .002, x + .002, y - bar / 2, y + bar / 2, -reach, 0)
  }
  const count = Math.round((x1 - x0) / .105)
  for (let i = 0; i <= count; i++) iron(x0 + (x1 - x0) * i / count - bar / 2, x0 + (x1 - x0) * i / count + bar / 2, y0, y1, -reach - .008, -reach - .004)
  for (const x of [x0, x1]) for (const z of [-reach * .33, -reach * .66]) iron(x - .003, x + .003, y0, y1, z - bar / 2, z + bar / 2)
  // Floor of the guard: slats, with pots, a tin and a rag on them.
  for (let z = -.03; z > -reach; z -= .055) iron(x0, x1, y0 - .004, y0, z - bar, z)
  for (let i = 0; i < 3; i++) if (r() < .75) plant(b, s, [x0 + .14 + r() * (x1 - x0 - .28), y0 + .004, -reach * (.4 + r() * .4)], .8 + r() * .5, seed + i)
  stain(b, s, STAIN.rust[seed % 2], x0 + .04, y0, .2, .9 + r() * .5)
  stain(b, s, STAIN.streak[seed % 4], x1 - .1, y0, .3, 1.2 + r() * .6)
}

// One leaf as a narrow strip growing from its foot at the origin up y, arched over toward -z by `droop`.
function leafBlade(rect: Rect, wide: number, long: number, droop: number, steps: number) {
  const geo = new T.PlaneGeometry(wide, long, 1, steps).translate(0, long / 2, 0), p = geo.attributes.position, uv = geo.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / long
    uv.setXY(i, ...rectUV(rect, p.getX(i) / wide + .5, t))
    p.setXYZ(i, p.getX(i), p.getY(i) * (1 - .3 * droop * t * t), -droop * long * t * t * .8)
  }
  geo.computeVertexNormals()
  return geo
}

// A plant in a clay pot or an old tin, built leaf by leaf. One kind is a clump of long blades arching out of the
// pot (the mother-in-law's tongue and spider plants of every Hong Kong sill); the other is a bush of thin stems with
// a small leaf every few centimetres. `size` scales the whole thing: 1 is a pot 14 cm across.
export function plant(b: Bins, s: Surfaces, at: V3, size: number, seed: number) {
  const r = seeded(seed * 59 + 7), tin = r() < .4, high = .13 * size, top = at[1] + high - .02
  b.lathe(s.hard, [[0, 0], [.05 * size, 0], [.068 * size, high], [.06 * size, high], [0, high - .02]], tin ? HARD.galv : HARD.rust, tin ? '#b9a26a' : '#b0694a', at, 9)
  const greens = ['#ffffff', '#d8e0c8', '#c2d2b4', '#e8ecc8', '#b4c4a4']
  const set = (geo: T.BufferGeometry, lean: number, yaw: number, x: number, y: number, z: number) =>
    b.shape(s.wash, geo.rotateX(-lean).rotateY(yaw), null, greens[Math.floor(r() * greens.length)], [x, y, z])
  if (r() < .5) {
    // Blades: the inner ones stand, the outer ones lean and arch right over.
    const edged = r() < .5 ? 1 : 0, count = 9 + Math.floor(r() * 6)
    for (let i = 0; i < count; i++) {
      const out = (i + r()) / count, long = (.2 + r() * .16) * size * (1.1 - out * .3), yaw = i * 2.4 + r()
      set(leafBlade(LEAF[edged], long * .17, long, .15 + out * .9, 3), .1 + out * .75, yaw, at[0] + Math.sin(yaw) * -.02 * size * out, top, at[2] + Math.cos(yaw) * -.02 * size * out)
    }
  } else {
    // A bush: stems lean out of the pot, and leaves stand off them to both sides, smaller toward the tip.
    const kind = 2 + Math.floor(r() * 2), stems = 5 + Math.floor(r() * 3)
    for (let k = 0; k < stems; k++) {
      const yaw = k * 2.2 + r(), lean = .12 + r() * .55, long = (.2 + r() * .16) * size
      const dx = -Math.sin(yaw) * Math.sin(lean), dy = Math.cos(lean), dz = -Math.cos(yaw) * Math.sin(lean)
      b.rod(s.hard, [at[0], top, at[2]], [at[0] + dx * long, top + dy * long, at[2] + dz * long], .0028 * size, HARD.bamboo, '#6a7a44', 4)
      for (let t = .28; t < 1.04; t += .15 + r() * .08) {
        const leaf = (.075 - t * .028) * size * (.8 + r() * .5)
        set(leafBlade(LEAF[kind], leaf * .75, leaf, .3 + r() * .5, 2), .7 + r() * .8, yaw + (r() < .5 ? 1.5 : -1.5) + (r() - .5), at[0] + dx * long * t, top + dy * long * t, at[2] + dz * long * t)
      }
    }
  }
}

// A collapsible gate of the kind every Hong Kong shop and stair had: channel pickets hung from a top track and
// joined by flat scissor bars. `pickets` are drawn up against the side given by `stackSide` (-1 the high x side,
// 1 the low x side); the rest of the opening is clear. The leading picket can carry a padlock.
export function foldingGate(b: Bins, s: Surfaces, x0: number, x1: number, foot: number, head: number, z: number, pickets: number, paint: string, stackSide: -1 | 1 = -1, lock = false) {
  const pitch = .062, tiers = Math.max(2, Math.round((head - foot) / .78))
  b.slab(s.hard, x0, x1, head, head + .04, z - .03, z + .03, HARD.paint, paint)
  b.slab(s.hard, x0, x1, foot, foot + .012, z - .02, z + .02, HARD.rust)
  for (let i = 0; i < pickets; i++) {
    const x = stackSide < 0 ? x1 - .03 - i * pitch : x0 + .03 + i * pitch, next = x + stackSide * pitch / 2
    b.slab(s.hard, x - .011, x + .011, foot + .012, head, z - .009, z + .009, i % 4 === 2 ? HARD.rust : HARD.paint, paint)
    if (i === pickets - 1) {
      if (!lock) continue
      // The hasp, a brass padlock hanging open, and its shackle.
      const lx = x + stackSide * .02
      b.box(s.hard, [lx, 1.12, z - .016], [.05, .09, .014], HARD.steel)
      b.box(s.hard, [lx, 1.02, z - .022], [.04, .05, .02], HARD.brass)
      b.tube(s.hard, [[lx - .013, 1.04, z - .022], [lx - .014, 1.085, z - .022], [lx + .012, 1.09, z - .022], [lx + .013, 1.05, z - .022]], .0035, HARD.alloy, '#ffffff', 4)
      continue
    }
    for (let tier = 0; tier < tiers; tier++) for (const lean of [-1, 1]) {
      const long = (head - foot) / tiers * .64, y = foot + (tier + .5) * (head - foot) / tiers
      b.box(s.hard, [next, y, z + lean * .013], [.011, long, .004], HARD.paint, shade(paint, .8), [0, 0, lean * Math.asin(pitch / long)])
    }
  }
}
