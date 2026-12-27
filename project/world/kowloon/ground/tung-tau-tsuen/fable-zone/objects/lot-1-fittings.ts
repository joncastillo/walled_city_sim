import * as T from 'three'
import { Parts, blend, col, type P3, type Tint, type UV } from './lot-1-kit'
import { finishes } from './lot-1-paint'
import { bits } from './lot-1-bits'

// The fittings every tenement front on this road carries: steel windows, window coolers, washing on bamboo,
// downpipes, roof aerials, plants in tins. Each adds its shapes to the lot's shared part lists.

// One part list per shared material. A lot fills these and then calls finish() once.
export function partSet() {
  const f = finishes(), b = bits()
  return { render: new Parts(f.render), iron: new Parts(f.iron, .5), plain: new Parts(f.plain, .6), sheet: new Parts(b.sheet), cloth: new Parts(b.cloth, .4), glass: new Parts(f.glass), rect: b.rect }
}
export type Set = ReturnType<typeof partSet>

export function finish(g: T.Group, s: Set, name: string) {
  for (const key of ['render', 'iron', 'plain', 'sheet', 'cloth', 'glass'] as const) if (!s[key].empty) g.add(s[key].mesh(name + '-' + key))
}

// A wall slab with window or door holes cut through it. Holes are [x0, x1, y0, y1], apart from each other in x.
export function pierced(p: Parts, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, holes: number[][], tint: Tint, uv: UV = {}) {
  let x = x0
  for (const [hx0, hx1, hy0, hy1] of [...holes].sort((a, b) => a[0] - b[0])) {
    if (hx0 > x) p.span(x, hx0, y0, y1, z0, z1, tint, uv)
    if (hy0 > y0) p.span(hx0, hx1, y0, hy0, z0, z1, tint, uv)
    if (hy1 < y1) p.span(hx0, hx1, hy1, y1, z0, z1, tint, uv)
    x = hx1
  }
  if (x < x1) p.span(x, x1, y0, y1, z0, z1, tint, uv)
}

// One leaf of two panes, hinged on its west edge and pushed open toward the street.
export function openLeaf(s: Set, x: number, y0: number, y1: number, z: number, wide: number, swing: number, paint: string, pane: string) {
  const place = new T.Matrix4().makeTranslation(x, 0, z).multiply(new T.Matrix4().makeRotationY(swing))
  const bar = (bx: number, by: number, bw: number, bh: number) => s.iron.add(new T.BoxGeometry(bw, bh, .02).translate(bx, by, 0).applyMatrix4(place), paint)
  bar(wide / 2, y0 + .011, wide, .022); bar(wide / 2, y1 - .011, wide, .022); bar(wide / 2, (y0 + y1) / 2, wide, .016)
  bar(.011, (y0 + y1) / 2, .022, y1 - y0); bar(wide - .011, (y0 + y1) / 2, .022, y1 - y0)
  for (const side of [0, Math.PI]) s.sheet.add(new T.PlaneGeometry(wide - .03, y1 - y0 - .03).rotateY(Math.PI + side).translate(wide / 2, (y0 + y1) / 2, side ? .004 : -.004).applyMatrix4(place), '#ffffff', { rect: s.rect(pane) })
  // The stay that holds it open.
  s.iron.rod([x + .02, y0 + .03, z], [x + Math.cos(swing) * wide * .6, y0 + .03, z - Math.sin(swing) * wide * .6], .004, '#3c3a36', 4)
}

// A steel casement set 11 cm back in its opening: frame, a mullion, a top light, glazing bars, glass, and a
// cement sill that throws the rain clear. zf is the wall face. bars is the number of panes up each leaf.
// With `open` (an angle) the west leaf stands open toward the street on its stay and the room shows dark behind.
export function casement(s: Set, x0: number, x1: number, y0: number, y1: number, zf: number, pane: string, paint: string, bars = 3, sill = '#a9a598', open = 0) {
  const w = x1 - x0, h = y1 - y0, zg = zf + .11, t = .032, top = y1 - h * .26, xm = (x0 + x1) / 2
  // The glass shows one picture across the whole window, so each part of it takes its own piece.
  const [u0, v0, u1, v1] = s.rect(pane), U = (x: number) => u0 + (u1 - u0) * (1 - (x - x0) / w), V = (y: number) => v0 + (v1 - v0) * (y - y0) / h
  const glass = (xa: number, xb: number, ya: number, yb: number) => s.sheet.face((xa + xb) / 2, (ya + yb) / 2, zg + .012, xb - xa, yb - ya, [U(xb), V(ya), U(xa), V(yb)])
  if (open) {
    glass(x0, x1, top, y1); glass(xm, x1, y0, top)
    s.plain.span(x0 + t, xm - t / 2, y0 + t, top - t / 2, zg + .014, zg + .018, '#14120f')
    openLeaf(s, x0 + t, y0 + t, top - t / 2, zg - .02, w / 2 - t * 1.5, open, paint, pane)
  } else glass(x0, x1, y0, y1)
  for (const x of [x0 + t / 2, xm, x1 - t / 2]) s.iron.box(x, (y0 + y1) / 2, zg, t, h, .03, paint)
  for (const y of [y0 + t / 2, top, y1 - t / 2]) s.iron.box(xm, y, zg - .002, w, t, .03, paint)
  for (let i = 1; i < bars; i++) s.iron.box(open ? (xm + x1) / 2 : xm, y0 + (top - y0) * i / bars, zg + .004, open ? w / 2 : w, .014, .016, paint)
  s.render.span(x0 - .05, x1 + .05, y0 - .07, y0, zf - .07, zf + .1, sill, { drip: x0 * .37 })
}

// A window cooler on an angle-iron shelf: the case stands 36 cm out of the wall face at zf. x is its middle,
// y its underside.
export function cooler(s: Set, x: number, y: number, zf: number, tone = '#b9b3a0') {
  const w = .58, h = .37, out = .36
  s.iron.span(x - w / 2, x + w / 2, y, y + h, zf - out, zf + .1, tone)
  // The front is modelled, not painted: a pressed bezel, a sunk grille of tilted louvres over a dark space, three
  // stiffeners, and a control plate with two knobs and a maker's strip.
  const zc = zf - out, gx0 = x - w / 2 + .03, gx1 = x + w * .2, gy0 = y + .035, gy1 = y + h - .035, rim = blend(tone, '#e6e2d4', .3)
  s.iron.span(x - w / 2, x + w / 2, y, y + .03, zc - .014, zc, rim); s.iron.span(x - w / 2, x + w / 2, y + h - .03, y + h, zc - .014, zc, rim)
  s.iron.span(x - w / 2, gx0, y + .03, y + h - .03, zc - .014, zc, rim); s.iron.span(gx1, x + w / 2, y + .03, y + h - .03, zc - .012, zc, blend(tone, '#77705e', .35))
  s.plain.span(gx0, gx1, gy0 - .005, gy1 + .005, zc - .002, zc, '#1b1a17')
  for (let ly = gy0 + .008; ly < gy1 - .004; ly += .021) s.iron.add(new T.BoxGeometry(gx1 - gx0, .004, .017).rotateX(-.6).translate((gx0 + gx1) / 2, ly, zc - .009), blend(rim, '#8a8676', (ly - gy0) / h * -.5 + .5))
  for (let i = 1; i < 4; i++) s.iron.box(gx0 + (gx1 - gx0) * i / 4, (gy0 + gy1) / 2, zc - .015, .008, gy1 - gy0, .006, rim)
  for (const ky of [.66, .4]) {
    s.plain.add(new T.CylinderGeometry(.021, .024, .02, 12).rotateX(Math.PI / 2).translate(x + w * .35, y + h * ky, zc - .022), '#2e2c28')
    s.plain.box(x + w * .35, y + h * ky + .012, zc - .033, .004, .02, .003, '#d8d4c4')
  }
  s.plain.box(x + w * .35, y + h * .17, zc - .014, w * .2, .018, .004, '#d6d2c2')
  for (const side of [-1, 1]) {
    s.sheet.face(x + side * (w / 2 + .003), y + h / 2, zf - out / 2, out - .02, h - .02, s.rect('coolerSide'), side * -Math.PI / 2)
    s.iron.rod([x + side * .22, y - .012, zf - out + .02], [x + side * .22, y - .012, zf], .011, '#5a4a3c', 5)
    s.iron.rod([x + side * .22, y - .012, zf - out + .04], [x + side * .22, y - .3, zf - .005], .009, '#5a4a3c', 5)
  }
  // The drip tube, and the lip of the case.
  s.iron.rod([x + .18, y + .02, zf - out + .1], [x + .2, y - .16, zf - out + .12], .006, '#2c2a26', 5)
  s.iron.span(x - w / 2 - .008, x + w / 2 + .008, y + h - .012, y + h + .006, zf - out - .008, zf + .02, '#8f8672')
}

// Garments as panels of cloth hanging below the pole (y 0). box is [x0, x1, y0, y1]. Each panel is a small grid,
// so the cloth can fold; panels of one garment share the same folds. A panel can be cut to shape:
// flare widens (or narrows) it toward its foot, cuff lifts its under edge toward both ends as a sleeve tapers to
// the wrist, neck scoops the middle of its top edge, and flap is a share of its length that hangs down the far
// side of the pole, as a towel or sheet is thrown over and not pegged.
type Panel = { box: [number, number, number, number], flare?: number, cuff?: number, neck?: number, flap?: number, dark?: number }
const garments: Record<string, Panel[]> = {
  // Threaded on the pole through both sleeves, the Hong Kong way.
  shirt: [{ box: [-.6, .6, -.17, 0], cuff: .38, neck: .045 }, { box: [-.26, .26, -.68, -.17], flare: 1.08 }],
  vest: [{ box: [-.19, -.1, -.16, 0], flare: 1.25 }, { box: [.1, .19, -.16, 0], flare: 1.25 }, { box: [-.21, .21, -.62, -.16], flare: 1.06, neck: .07 }],
  trousers: [{ box: [-.2, .2, -.3, 0], dark: .9 }, { box: [-.22, -.02, -.92, -.3], flare: .8 }, { box: [.02, .22, -.92, -.3], flare: .8 }],
  shorts: [{ box: [-.2, .2, -.24, 0], dark: .9 }, { box: [-.24, -.02, -.42, -.24], flare: 1.08 }, { box: [.02, .24, -.42, -.24], flare: 1.08 }],
  towel: [{ box: [-.2, .2, -.66, 0], flap: .55 }],
  sheet: [{ box: [-.55, .55, -.95, 0], flap: .4 }],
}
const dyes = ['#e8e6de', '#dfe3e6', '#f0ede4', '#9fb4c8', '#3d4a66', '#b2584f', '#d8b9b6', '#8d8f8c', '#b9ab86', '#35383c', '#d7cf9c', '#6f8f7a', '#c9ced6']

// One garment or cloth hung with its top edge at (x, y, z). kind is a key of the list above. The cloth is held
// flat at the pole and folds more toward its foot, where it also swings a little out of plumb; the hem is uneven
// and its corners hang low. A darker tint in the folds stands in for their shade.
export function garment(s: Set, kind: string, x: number, y: number, z: number, tint: string, r: () => number, turn = 0) {
  const sx = .92 + r() * .16, sy = .9 + r() * .2, phase = r() * 6, folds = 9 + r() * 8, skew = (r() - .5) * .08, swing = (r() - .5) * .09
  const panels = garments[kind], high = -Math.min(...panels.map(p => p.box[2])) * sy, deep = (.014 + r() * .02) * (1 + high * 1.2)
  const base = col(tint), place = new T.Matrix4().makeTranslation(x, y, z).multiply(new T.Matrix4().makeRotationY(turn + (r() - .5) * .3))
  // How far the cloth stands out of its plane at a point, and how deep in a fold that point lies (-1 to 1).
  const hang = (py: number) => Math.min(1, -py * 3 + .12)
  const wave = (px: number, py: number, shift: number) => Math.sin(px * folds + phase + shift + py * 2) * deep * hang(py) + (swing + Math.sin(px * 2.6 + phase * 1.7 + shift) * .03) * (py / high) ** 2 * high
  const panel = (p: Panel, back: boolean) => {
    const [x0, x1, top0, top1] = p.box, long = back ? p.flap! : 1, y0 = top1 + (top0 - top1) * long, y1 = top1
    const w = (x1 - x0) * sx, h = (y1 - y0) * sy, cx = (x0 + x1) / 2 * sx, foot = y0 * sy, head = y1 * sy, shift = back ? 2.1 : 0
    const nx = Math.max(2, Math.round(w / .078)), ny = Math.max(2, Math.round(h / .11)), last = Math.abs(foot + high) < .005 || back
    const geo = new T.PlaneGeometry(w, h, nx, ny).translate(cx, (foot + head) / 2, 0), at = geo.getAttribute('position'), shades: number[] = []
    for (let i = 0; i < at.count; i++) {
      let px = at.getX(i), py = at.getY(i)
      const v = (head - py) / h, side = (px - cx) / (w / 2)
      if (p.flare) px = cx + (px - cx) * (1 + (p.flare - 1) * v)
      if (p.cuff) py = head + (py - head) * (1 - p.cuff * side * side)
      if (p.neck && v < .01 && Math.abs(px) < .1) py -= p.neck * (1 - (px / .1) ** 2)
      // The hem: uneven, and the corners of a loose cloth hang lower than its middle.
      if (last && v > .99) py += Math.sin(px * folds * .5 + phase) * .012 - (p.flap ? .03 * Math.abs(side) ** 3 : 0)
      // A cloth thrown over the pole lies against it on both sides.
      const lift = p.flap ? (back ? .015 : -.015) : 0
      at.setXYZ(i, px + py * skew, py, wave(px, py, shift) + lift)
      const inFold = Math.cos(px * folds + phase + shift + py * 2) * hang(py)
      shades.push((.76 + .24 * inFold) * (p.dark ?? 1) * (back ? .78 : 1) * (1 - .1 * v))
    }
    geo.computeVertexNormals()
    let n = 0
    const out = new T.Color()
    s.cloth.add(geo.applyMatrix4(place), () => out.copy(base).multiplyScalar(shades[n++]))
  }
  for (const p of panels) {
    panel(p, false)
    if (!p.flap) continue
    panel(p, true)
    // The fold over the top of the pole.
    const [x0, x1] = p.box, ridge = new T.PlaneGeometry((x1 - x0) * sx, .03, 1, 1).rotateX(-Math.PI / 2).translate((x0 + x1) / 2 * sx, .0215, 0)
    s.cloth.add(ridge.applyMatrix4(place), tint)
    for (const side of [-1, 1]) s.cloth.add(new T.PlaneGeometry((x1 - x0) * sx, .0215, 1, 1).translate((x0 + x1) / 2 * sx, .0108, side * .015).applyMatrix4(place), tint)
  }
}

// A bamboo pole from a to b with washing along it. fill is the share of the pole that is taken.
export function washing(s: Set, a: P3, b: P3, r: () => number, fill = .8) {
  s.plain.rod(a, b, .013, '#b89b5c', 6)
  const long = Math.hypot(b[0] - a[0], b[2] - a[2]), turn = Math.atan2(-(b[2] - a[2]), b[0] - a[0])
  const kinds = Object.keys(garments)
  for (let u = .1; u < long - .2;) {
    const kind = kinds[Math.floor(r() * (long > 1.6 ? 6 : 5))], half = Math.max(...garments[kind].map(panel => panel.box[1]))
    u += half
    if (u + half > long - .05) break
    const t = u / long
    if (r() < fill) garment(s, kind, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - .008, a[2] + (b[2] - a[2]) * t, dyes[Math.floor(r() * dyes.length)], r, turn)
    u += half + .04 + r() * .12
  }
}

// A cast iron downpipe on the wall face from y0 up to y1: socket collars every length, straps to the wall, and
// a shoe at the foot when it reaches the pavement.
export function stack(s: Set, x: number, zf: number, y0: number, y1: number, radius = .05, tint = '#57534a', every = 1.83) {
  const z = zf - radius - .03
  s.iron.rod([x, y0, z], [x, y1, z], radius, tint, 10)
  for (let y = y0 + .4; y < y1; y += every) {
    s.iron.rod([x, y, z], [x, y + .1, z], radius * 1.28, tint, 10)
    s.iron.box(x, y + .16, z + radius / 2 + .012, radius * 3.2, .03, radius + .034, '#4a3a2c')
  }
  if (y0 < .5) s.iron.rod([x, y0 + .01, z], [x, y0 - .1, z - .12], radius, tint, 10)
}

// A fishbone television aerial on a pole, guyed with wire. Kowloon roofs were a forest of them.
export function aerial(s: Set, x: number, y: number, z: number, high: number, turn: number) {
  const dark = '#8b8a84', cx = Math.cos(turn), cz = Math.sin(turn)
  s.iron.rod([x, y, z], [x, y + high, z], .014, dark, 6)
  for (const [at, long] of [[high - .1, .95], [high - .55, .7]]) {
    s.iron.rod([x - cx * long / 2, y + at, z - cz * long / 2], [x + cx * long / 2, y + at, z + cz * long / 2], .008, dark, 5)
    for (let i = 0; i < 6; i++) {
      const u = (i / 5 - .5) * long * .92, half = .3 - i * .03
      s.iron.rod([x + cx * u + cz * half, y + at, z + cz * u - cx * half], [x + cx * u - cz * half, y + at, z + cz * u + cx * half], .004, dark, 4)
    }
  }
  for (const [dx, dz] of [[.7, .3], [-.6, .5], [.1, -.4]]) s.iron.rod([x, y + high * .6, z], [x + dx, y, z + dz], .0025, '#3c3a36', 3)
}

// A plant in a biscuit tin or clay pot: stems leaning out of the tin, a pointed leaf blade every few centimetres.
// size is the height of the plant above its tin.
export function plant(s: Set, x: number, y: number, z: number, size: number, r: () => number) {
  const tin = ['#8f3b2c', '#3f5f7a', '#b59a4a', '#7a5a44', '#a9a69a'][Math.floor(r() * 5)], rad = .07 + r() * .04, top = y + .16
  s.plain.add(new T.CylinderGeometry(rad, rad * .85, .16, 8).translate(x, y + .08, z), tin)
  s.plain.add(new T.CylinderGeometry(rad * .92, rad * .92, .01, 8).translate(x, top - .012, z), '#3a2f24')
  const greens = ['#4f6b3a', '#3c5a30', '#6a7f45', '#2f4a2c'], stems = 5 + Math.floor(r() * 4), pts: number[] = [], cols: number[] = []
  for (let i = 0; i < stems; i++) {
    const lean = .15 + r() * .5, around = r() * 6.28, high = size * (.6 + r() * .4), dx = Math.sin(around) * lean, dz = Math.cos(around) * lean
    s.plain.rod([x, top - .02, z], [x + dx * high, top + high, z + dz * high], .004, '#4a4a2c', 4)
    for (let t = .25; t < 1.02; t += .11 + r() * .06) {
      // One blade: a kite of two triangles from the stem out, drooping at its tip.
      const bx = x + dx * high * t, by = top + high * t, bz = z + dz * high * t, turn = r() * 6.28, long = size * (.22 + r() * .16), wide = long * .28
      const ox = Math.sin(turn), oz = Math.cos(turn), c = col(greens[Math.floor(r() * greens.length)]), droop = long * (.1 + r() * .5)
      const mid = [bx + ox * long * .5, by + long * .12, bz + oz * long * .5], tip = [bx + ox * long, by - droop + long * .12, bz + oz * long]
      pts.push(bx, by, bz, mid[0] - oz * wide, mid[1], mid[2] + ox * wide, tip[0], tip[1], tip[2], bx, by, bz, tip[0], tip[1], tip[2], mid[0] + oz * wide, mid[1] - wide * .3, mid[2] - ox * wide)
      for (let k = 0; k < 6; k++) cols.push(c.r, c.g, c.b)
    }
  }
  const leaves = new T.BufferGeometry()
  leaves.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  const tints = cols, out = new T.Color()
  let n = 0
  s.cloth.add(leaves, () => { out.setRGB(tints[n], tints[n + 1], tints[n + 2]); n += 3; return out })
}

// Flat iron bars round a balcony: uprights on the face and both sides, flat rails riveted across them.
export function cage(s: Set, x0: number, x1: number, y0: number, y1: number, zf: number, zb: number, paint: string, pitch = .105, floor = false) {
  const n = Math.round((x1 - x0) / pitch), m = Math.round((zb - zf) / pitch)
  for (let i = 0; i <= n; i++) s.iron.box(x0 + (x1 - x0) * i / n, (y0 + y1) / 2, zf, .026, y1 - y0, .005, paint)
  for (const x of [x0, x1]) for (let i = 1; i <= m; i++) s.iron.box(x, (y0 + y1) / 2, zf + (zb - zf) * i / m, .005, y1 - y0, .026, paint)
  const rails = Math.max(2, Math.round((y1 - y0) / .48))
  for (let i = 0; i <= rails; i++) {
    const y = y0 + .02 + (y1 - y0 - .04) * i / rails
    s.iron.box((x0 + x1) / 2, y, zf - .006, x1 - x0 + .03, .032, .006, paint)
    for (const x of [x0, x1]) s.iron.box(x + (x === x0 ? -.006 : .006), y, (zf + zb) / 2, .006, .032, zb - zf, paint)
  }
  if (floor) for (let i = 0; i <= m; i++) s.iron.box((x0 + x1) / 2, y0, zf + (zb - zf) * i / m, x1 - x0, .006, .03, paint)
}

// Corrugated iron with real rolls 76 mm apart. The sheet starts at `corner`, runs `wide` along `across` and `long`
// along `down` (both unit vectors, the rolls running along `down`), and faces across x down. The painted sheet
// shows sixteen rolls, so the sheet is laid in runs of sixteen. With `both` the underside is modelled as well.
const ROLL = .076
export function ribbed(s: Set, corner: P3, across: P3, wide: number, down: P3, long: number, tint: Tint = '#ffffff', both = true) {
  const u = new T.Vector3(...across), v = new T.Vector3(...down), n = u.clone().cross(v).normalize(), o = new T.Vector3(...corner), rect = s.rect('sheet')
  for (let from = 0; from < wide - .001; from += ROLL * 16) {
    const run = Math.min(ROLL * 16, wide - from), cols = Math.max(1, Math.ceil(run / ROLL * 4)), at: number[] = [], uv: number[] = [], index: number[] = []
    for (let i = 0; i <= cols; i++) for (let j = 0; j < 2; j++) {
      const x = from + run * i / cols, p = o.clone().addScaledVector(u, x).addScaledVector(v, j * long).addScaledVector(n, Math.cos(x / ROLL * Math.PI * 2) * .009)
      at.push(p.x, p.y, p.z); uv.push((x - from) / (ROLL * 16), 1 - j)
    }
    for (let i = 0; i < cols; i++) { const a = i * 2; index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); if (both) index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(at, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(index)
    geo.computeVertexNormals()
    s.sheet.add(geo, tint, { rect })
  }
}

// A sloping sheet of corrugated iron: x0 to x1, from the wall line (zb, yb) down to its outer edge (zf, yf).
export function leanSheet(s: Set, x0: number, x1: number, zb: number, yb: number, zf: number, yf: number, tint = '#ffffff') {
  const long = Math.hypot(zb - zf, yb - yf)
  ribbed(s, [x0, yb, zb], [1, 0, 0], x1 - x0, [0, (yf - yb) / long, (zf - zb) / long], long, tint)
}

// A corrugated sheet stood upright facing the street: x0 to x1, y0 up to y1, at z. Seen from the street only.
export function hungSheet(s: Set, x0: number, x1: number, y0: number, y1: number, z: number, tint = '#ffffff') {
  ribbed(s, [x0, y1, z], [1, 0, 0], x1 - x0, [0, -1, 0], y1 - y0, tint, false)
}

// What gets left on a balcony floor, seen through the bars: a plastic pail, a low stool, cartons, a mop stood in
// a corner, a row of bottles, a folded canvas bed against the wall. x0 to x1 along the balcony, y its floor, zf its
// street side and zb the wall. Which things a balcony has is drawn from r.
export function clutter(s: Set, x0: number, x1: number, y: number, zf: number, zb: number, r: () => number) {
  const spot = () => x0 + .15 + r() * (x1 - x0 - .3)
  if (r() < .75) {
    // A pail with a wire handle fallen to one side.
    const x = spot(), z = zf + .2 + r() * .1, tint = ['#b3342c', '#2f6aa8', '#3f8a5a', '#d9a43a'][Math.floor(r() * 4)]
    s.plain.add(new T.CylinderGeometry(.14, .105, .25, 12, 1, true).translate(x, y + .125, z), tint)
    s.plain.add(new T.CylinderGeometry(.1, .105, .012, 12).translate(x, y + .01, z), blend(tint, '#2a2622', .5))
    s.plain.add(new T.TorusGeometry(.142, .008, 4, 12).rotateX(Math.PI / 2).translate(x, y + .25, z), tint)
    s.iron.add(new T.TorusGeometry(.14, .004, 4, 10, Math.PI).rotateX(-.5).translate(x, y + .25, z), '#8f8d86')
  }
  if (r() < .6) {
    // A low stool of deal.
    const x = spot(), z = (zf + zb) / 2 + (r() - .5) * .1, wood = blend('#a8875a', '#6a5a48', r())
    s.plain.box(x, y + .27, z, .3, .025, .22, wood)
    for (const dx of [-.12, .12]) for (const dz of [-.08, .08]) s.plain.box(x + dx, y + .13, z + dz, .03, .26, .03, wood)
  }
  if (r() < .6) {
    // Cartons, one on another, the upper one askew.
    const x = spot(), z = zb - .26, kraft = blend('#b39062', '#8a7350', r())
    s.plain.box(x, y + .15, z, .42, .3, .3, kraft)
    s.plain.add(new T.BoxGeometry(.36, .24, .28).rotateY(.2 + r() * .4).translate(x + .02, y + .42, z), blend(kraft, '#d0b890', .3))
  }
  if (r() < .7) {
    // A mop stood on its head in the corner, and a broom beside it.
    const x = r() < .5 ? x0 + .1 : x1 - .1, lean = x < (x0 + x1) / 2 ? .08 : -.08
    s.plain.rod([x, y, zb - .14], [x + lean, y + 1.25, zb - .03], .012, '#b89b5c', 5)
    // Its strings hang down round the stick, grey with use.
    s.cloth.add(new T.CylinderGeometry(.03, .075, .24, 7, 2, true).translate(x + lean * .92, y + 1.12, zb - .04), '#7f7a6c')
    s.plain.rod([x + lean * 2, y, zb - .2], [x + lean * 3, y + 1.1, zb - .03], .011, '#8a6a44', 5)
    s.cloth.add(new T.BoxGeometry(.2, .16, .04).translate(x + lean * 2, y + .08, zb - .2), '#a58a52')
  }
  if (r() < .5) {
    // Bottles along the foot of the wall: soy, oil, an empty or two.
    const x = spot()
    for (let i = 0; i < 4; i++) {
      const tint = ['#3a2a1a', '#4a5a34', '#8a6a2a', '#2a3a2a'][Math.floor(r() * 4)], bx = x + i * .085, high = .2 + r() * .08
      s.plain.add(new T.CylinderGeometry(.032, .034, high, 8).translate(bx, y + high / 2, zb - .07), tint)
      s.plain.add(new T.CylinderGeometry(.012, .028, .07, 8).translate(bx, y + high + .035, zb - .07), tint)
    }
  }
  if (r() < .4) {
    // A canvas camp bed folded flat and stood against the wall.
    const x = spot()
    s.plain.add(new T.BoxGeometry(.66, 1.5, .05).rotateX(-.09).translate(x, y + .75, zb - .1), '#77704f')
    for (const dx of [-.33, .33]) s.plain.add(new T.BoxGeometry(.03, 1.56, .06).rotateX(-.09).translate(x + dx, y + .78, zb - .1), '#8a6a44')
  }
}

// A panelled timber door in its frame, set back in a wall opening: x0 to x1 and y0 up are the opening, zf the wall
// face. Jambs and head, a leaf of stiles and rails with two sunk panels, a knob on a plate, hinge knuckles, a
// cement threshold, and over it a fanlight with glass and iron bars. `gate` draws a folding steel gate half
// across in front; `curtain` leaves the doorway open behind a cotton door curtain hung on a wire. The frame
// starts `inset` behind the wall face and is 9 cm deep.
export function panelDoor(s: Set, x0: number, x1: number, y0: number, zf: number, paint: string, r: () => number, kind: 'shut' | 'gate' | 'curtain' = 'shut', inset = .03) {
  const high = 1.98, head = y0 + high, top = y0 + 2.3, zl = zf + inset + .03, zb = zf + inset + .09, frame = blend(paint, '#5a5347', .25), worn = blend(paint, '#8a7a62', .4)
  // The dark of the room, and the frame round leaf and fanlight.
  s.plain.span(x0, x1, y0, top, zb + .002, zb + .007, '#14120f')
  for (const x of [x0, x1 - .045]) s.plain.span(x, x + .045, y0, top, zf + inset, zb, frame)
  s.plain.span(x0 + .045, x1 - .045, head, head + .045, zf + inset, zb, frame)
  s.plain.span(x0 + .045, x1 - .045, top - .04, top, zf + inset, zb, frame)
  s.render.span(x0 + .045, x1 - .045, y0, y0 + .035, zf - .03, zb, '#8f8b80', { drip: x0 * .7 })
  // Fanlight: dusty glass 3 cm behind three bars.
  s.sheet.face((x0 + x1) / 2, (head + .045 + top - .04) / 2, zl + .03, x1 - x0 - .09, top - head - .085, s.rect(r() < .5 ? 'panePaper' : 'pane'))
  for (let i = 1; i < 4; i++) s.iron.rod([x0 + (x1 - x0) * i / 4, head + .045, zl], [x0 + (x1 - x0) * i / 4, top - .04, zl], .006, '#4a4038', 4)
  const l0 = x0 + .05, l1 = x1 - .05, f0 = y0 + .04
  if (kind === 'curtain') {
    // A wire across the head and a curtain of washed-out cotton to within a hand of the floor, pushed a little aside.
    s.iron.rod([l0, head - .06, zl], [l1, head - .06, zl], .003, '#8a8a84', 4)
    const w = (l1 - l0) * .86, h = high - .3, cloth = new T.PlaneGeometry(w, h, 16, 6), at = cloth.getAttribute('position'), phase = r() * 6, shades: number[] = []
    for (let i = 0; i < at.count; i++) {
      const u = at.getX(i) / w + .5, v = .5 - at.getY(i) / h, fold = Math.sin(u * 30 + phase + v * 1.5)
      at.setXYZ(i, at.getX(i) * (1 - .12 * v) - .03 * v, at.getY(i) + (v > .99 ? Math.sin(u * 17 + phase) * .012 : 0), fold * (.012 + .014 * v))
      shades.push(.72 + .28 * Math.cos(u * 30 + phase + v * 1.5) * (.5 + .5 * v) - .12 * v)
    }
    cloth.computeVertexNormals()
    let n = 0
    const base = col(['#b9c4b0', '#c9b9a0', '#a9b4c4', '#c4a9a4'][Math.floor(r() * 4)]), out = new T.Color()
    s.cloth.add(cloth.rotateY(Math.PI).translate(l0 + w / 2 + .01, head - .07 - h / 2, zl), () => out.copy(base).multiplyScalar(shades[n++]))
    return
  }
  // The leaf: two stiles, three rails, two panels sunk 14 mm, a bead of shade round each.
  const low = col(worn), full = col(paint), mixed = new T.Color(), kick = (_x: number, y: number) => mixed.lerpColors(low, full, Math.min(1, (y - f0) / .45))
  for (const x of [l0, l1 - .095]) s.plain.span(x, x + .095, f0, head - .004, zl, zl + .04, kick, undefined, [1, 3, 1])
  const rails: [number, number][] = [[f0, .2], [f0 + .86, .13], [head - .114, .11]]
  for (const [y, h] of rails) s.plain.span(l0 + .095, l1 - .095, y, y + h, zl + .001, zl + .039, y === f0 ? worn : paint)
  for (const [a, b] of [[f0 + .2, f0 + .86], [f0 + .99, head - .114]]) {
    s.plain.span(l0 + .095, l1 - .095, a, b, zl + .014, zl + .03, blend(paint, '#3a342c', .16))
    s.plain.span(l0 + .11, l1 - .11, a + .015, b - .015, zl + .009, zl + .014, blend(paint, '#e8e4d8', .08))
  }
  // Knob and plate at the latch side, worn bright; three hinge knuckles at the other.
  s.iron.box(l0 + .05, f0 + .98, zl - .002, .04, .15, .004, '#8a8468')
  s.iron.rod([l0 + .05, f0 + 1.0, zl - .004], [l0 + .05, f0 + 1.0, zl - .035], .008, '#a89858', 6)
  s.iron.add(new T.SphereGeometry(.024, 7, 5).scale(1, 1, .7).translate(l0 + .05, f0 + 1.0, zl - .045), '#b8a660')
  for (const y of [f0 + .2, f0 + 1.0, f0 + 1.72]) s.iron.rod([l1 + .004, y, zl - .004], [l1 + .004, y + .09, zl - .004], .007, '#4a4038', 4)
  if (kind !== 'gate') return
  // The folding gate: a top track, uprights of flat iron drawn half across, and the lattice between each pair.
  const zg = zf + .012, span = (x1 - x0) * (.45 + r() * .2), n = 6, steel = blend('#7a7668', '#6a4a34', r() * .6)
  s.iron.span(x0, x1, head - .03, head, zg - .012, zg + .012, steel)
  for (let i = 0; i <= n; i++) {
    const x = x1 - .03 - span * i / n
    s.iron.box(x, y0 + high / 2 - .01, zg, .018, high - .09, .005, steel)
    if (i < n) for (let y = y0 + .16; y < head - .5; y += .44) for (const side of [-1, 1]) s.iron.add(new T.BoxGeometry(Math.hypot(span / n, .34), .012, .003).rotateZ(side * Math.atan2(.34, span / n)).translate(x - span / n / 2, y + .17, zg + side * .007), steel)
  }
}
