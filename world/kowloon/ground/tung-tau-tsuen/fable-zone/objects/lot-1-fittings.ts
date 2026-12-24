import * as T from 'three'
import { Parts, col, type P3, type Tint, type UV } from './lot-1-kit'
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

// A steel casement set 11 cm back in its opening: frame, a mullion, a top light, glazing bars, glass, and a
// cement sill that throws the rain clear. zf is the wall face. bars is the number of panes up each leaf.
export function casement(s: Set, x0: number, x1: number, y0: number, y1: number, zf: number, pane: string, paint: string, bars = 3, sill = '#a9a598') {
  const w = x1 - x0, h = y1 - y0, zg = zf + .11, t = .032, top = y1 - h * .26
  s.sheet.face((x0 + x1) / 2, (y0 + y1) / 2, zg + .012, w, h, s.rect(pane))
  for (const x of [x0 + t / 2, (x0 + x1) / 2, x1 - t / 2]) s.iron.box(x, (y0 + y1) / 2, zg, t, h, .03, paint)
  for (const y of [y0 + t / 2, top, y1 - t / 2]) s.iron.box((x0 + x1) / 2, y, zg - .002, w, t, .03, paint)
  for (let i = 1; i < bars; i++) s.iron.box((x0 + x1) / 2, y0 + (top - y0) * i / bars, zg + .004, w, .014, .016, paint)
  s.render.span(x0 - .05, x1 + .05, y0 - .07, y0, zf - .07, zf + .1, sill, { drip: x0 * .37 })
}

// A window cooler on an angle-iron shelf: the case stands 36 cm out of the wall face at zf. x is its middle,
// y its underside.
export function cooler(s: Set, x: number, y: number, zf: number, tone = '#b9b3a0') {
  const w = .58, h = .37, out = .36
  s.iron.span(x - w / 2, x + w / 2, y, y + h, zf - out, zf + .1, tone)
  s.sheet.face(x, y + h / 2, zf - out - .003, w - .012, h - .012, s.rect('coolerFront'))
  for (const side of [-1, 1]) {
    s.sheet.face(x + side * (w / 2 + .003), y + h / 2, zf - out / 2, out - .02, h - .02, s.rect('coolerSide'), side * -Math.PI / 2)
    s.iron.rod([x + side * .22, y - .012, zf - out + .02], [x + side * .22, y - .012, zf], .011, '#5a4a3c', 5)
    s.iron.rod([x + side * .22, y - .012, zf - out + .04], [x + side * .22, y - .3, zf - .005], .009, '#5a4a3c', 5)
  }
  // The drip tube, and the lip of the case.
  s.iron.rod([x + .18, y + .02, zf - out + .1], [x + .2, y - .16, zf - out + .12], .006, '#2c2a26', 5)
  s.iron.span(x - w / 2 - .008, x + w / 2 + .008, y + h - .012, y + h + .006, zf - out - .008, zf + .02, '#8f8672')
}

// Garments as strips of cloth [x0, x1, y0, y1] hanging below the pole (y 0). Each strip is a small grid, so the
// cloth can fold; strips of one garment share the same folds.
const garments: Record<string, number[][]> = {
  // Threaded on the pole through both sleeves, the Hong Kong way.
  shirt: [[-.6, .6, -.17, 0], [-.26, .26, -.68, -.17]],
  vest: [[-.18, -.1, -.16, 0], [.1, .18, -.16, 0], [-.21, .21, -.62, -.16]],
  trousers: [[-.2, .2, -.3, 0], [-.22, -.02, -.92, -.3], [.02, .22, -.92, -.3]],
  shorts: [[-.2, .2, -.24, 0], [-.24, -.02, -.42, -.24], [.02, .24, -.42, -.24]],
  towel: [[-.2, .2, -.66, 0]],
  sheet: [[-.55, .55, -.95, 0]],
}
const dyes = ['#e8e6de', '#dfe3e6', '#f0ede4', '#9fb4c8', '#3d4a66', '#b2584f', '#d8b9b6', '#8d8f8c', '#b9ab86', '#35383c', '#d7cf9c', '#6f8f7a', '#c9ced6']

// One garment or cloth hung with its top edge at (x, y, z). kind is a key of the list above. The cloth is pinned
// flat at the pole and folds more toward its foot; a darker tint in the folds stands in for their shade.
export function garment(s: Set, kind: string, x: number, y: number, z: number, tint: string, r: () => number, turn = 0) {
  const sx = .92 + r() * .16, sy = .9 + r() * .2, phase = r() * 6, folds = 9 + r() * 8, deep = .012 + r() * .02, skew = (r() - .5) * .08
  const base = col(tint), out = new T.Color(), place = new T.Matrix4().makeTranslation(x, y, z).multiply(new T.Matrix4().makeRotationY(turn + (r() - .5) * .3))
  const fold = (px: number, py: number) => Math.sin(px * folds + phase + py * 2) * deep * Math.min(1, -py * 3 + .15)
  for (const [x0, x1, y0, y1] of garments[kind]) {
    const nx = Math.max(2, Math.round((x1 - x0) * sx / .07)), ny = Math.max(2, Math.round((y1 - y0) * sy / .12))
    const geo = new T.PlaneGeometry((x1 - x0) * sx, (y1 - y0) * sy, nx, ny).translate((x0 + x1) / 2 * sx, (y0 + y1) / 2 * sy, 0), at = geo.getAttribute('position')
    for (let i = 0; i < at.count; i++) { const px = at.getX(i), py = at.getY(i); at.setXYZ(i, px + py * skew, py, fold(px, py)) }
    geo.computeVertexNormals()
    s.cloth.add(geo.applyMatrix4(place), (wx, wy, wz) => {
      const local = Math.cos(((wx - x) * Math.cos(turn) - (wz - z) * Math.sin(turn)) * folds + phase + (wy - y) * 2)
      return out.copy(base).multiplyScalar(.82 + .18 * local * Math.min(1, (y - wy) * 3 + .15))
    })
  }
}

// A bamboo pole from a to b with washing along it. fill is the share of the pole that is taken.
export function washing(s: Set, a: P3, b: P3, r: () => number, fill = .8) {
  s.plain.rod(a, b, .013, '#b89b5c', 6)
  const long = Math.hypot(b[0] - a[0], b[2] - a[2]), turn = Math.atan2(-(b[2] - a[2]), b[0] - a[0])
  const kinds = Object.keys(garments)
  for (let u = .1; u < long - .2;) {
    const kind = kinds[Math.floor(r() * (long > 1.6 ? 6 : 5))], half = Math.max(...garments[kind].map(strip => strip[1]))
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

// A sloping sheet of corrugated iron: x0 to x1, from the wall line (zb, yb) down to its outer edge (zf, yf).
export function leanSheet(s: Set, x0: number, x1: number, zb: number, yb: number, zf: number, yf: number, tint = '#ffffff') {
  const long = Math.hypot(zb - zf, yb - yf)
  const geo = new T.BoxGeometry(x1 - x0, .012, long).rotateX(-Math.atan2(yb - yf, zb - zf)).translate((x0 + x1) / 2, (yb + yf) / 2, (zb + zf) / 2)
  s.sheet.add(geo, tint, { rect: s.rect('sheet') })
}
