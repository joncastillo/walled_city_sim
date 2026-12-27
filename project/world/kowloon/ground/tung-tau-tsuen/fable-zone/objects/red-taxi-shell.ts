import * as T from 'three'
import { type P3, type Parts, type UVOf } from './double-decker-bus-kit'

// The pressed steel body of the saloon below the windows, drawn round its plan outline: at every station of the
// outline a short upright profile (tucked sill, barrelled flank, creased shoulder) is stood up, so the corners round
// in plan and the wheel openings are cut by lifting the foot of the profile. Nose toward -x. Metres.
export const NOSE = -2.35, TAIL = 2.35, WIDE = .845
export const axles = [-1.36, 1.38], HUB = .31, ARCH = .385
// Along the car: where the screen meets the bonnet, the door edges, and where the rear screen meets the boot.
export const COWL = -.97, DOORS = [-.93, .12, 1.05], DECK = 1.47

export type Station = { x: number, z: number, nx: number, nz: number, along: number }

// Half the width of the body at x, between the rounded corners: fullest at the middle pillar.
const CORNER = .2, ENDS = .8
export const halfAt = (x: number) => ENDS + (WIDE - ENDS) * (1 - (x / (TAIL - CORNER)) ** 2)

// The top of the pressed body: bonnet rising to the screen, a level waist, the boot falling a little to the tail.
export function topAt(x: number) {
  const pts: [number, number][] = [[NOSE, .815], [NOSE + .25, .838], [COWL, .925], [DECK, .945], [TAIL - .2, .928], [TAIL, .905]]
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]
    return y0 + (y1 - y0) * T.MathUtils.clamp((x - x0) / (x1 - x0), 0, 1)
  }
  return pts[pts.length - 1][1]
}
// The foot of the body: the sills, lifted over each wheel, and the valances under the bumpers.
const sillAt = (x: number) => .25 + .05 * T.MathUtils.smoothstep(Math.abs(x), 1.95, 2.3)
export function footAt(x: number) {
  let y = sillAt(x)
  for (const a of axles) if (Math.abs(x - a) < ARCH) y = Math.max(y, HUB + Math.sqrt(ARCH * ARCH - (x - a) ** 2))
  return y
}

// Stations round the near half of the outline (z >= 0), from the middle of the nose to the middle of the tail.
export function outline() {
  const pts: [number, number][] = []
  const flat = ENDS - CORNER
  for (let i = 0; i <= 5; i++) pts.push([NOSE + .025 * (i / 5) ** 2, flat * i / 5])
  for (let i = 1; i <= 8; i++) { const a = i / 8 * Math.PI / 2; pts.push([NOSE + .025 + CORNER * (1 - Math.cos(a)), flat + CORNER * Math.sin(a)]) }
  // Along the flank: even steps, with extra stations where each wheel opening begins, ends and turns fastest.
  const xs = new Set<number>()
  for (let x = NOSE + CORNER + .08; x < TAIL - CORNER - .04; x += .07) xs.add(+x.toFixed(3))
  for (const a of axles) for (let i = 0; i <= 12; i++) xs.add(+(a - ARCH * Math.cos(i / 12 * Math.PI)).toFixed(3))
  for (const x of [...xs].sort((p, q) => p - q)) pts.push([x, halfAt(x)])
  for (let i = 7; i >= 0; i--) { const a = i / 8 * Math.PI / 2; pts.push([TAIL - .02 - CORNER * (1 - Math.cos(a)), flat + CORNER * Math.sin(a)]) }
  for (let i = 4; i >= 0; i--) pts.push([TAIL - .02 * (i / 5) ** 2, flat * i / 5])
  let along = 0
  return pts.map(([x, z], i): Station => {
    const [ax, az] = pts[Math.max(0, i - 1)], [bx, bz] = pts[Math.min(pts.length - 1, i + 1)]
    const tx = bx - ax, tz = bz - az, long = Math.hypot(tx, tz)
    if (i) along += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1])
    return { x, z, nx: -tz / long, nz: tx / long, along }
  })
}

// The rows of the upright profile at one station: [height, how far in from the outline]. The rows are set out from
// the sill, the same at every station, so the flank and shoulder run true past the wheels; a wheel opening only
// lifts the rows it cuts up to its own edge. The shoulder is a quarter round in seven steps, fine enough that its
// highlight is one clean line.
const SHOULDER = 7
export function profile(st: Station): [number, number][] {
  const top = topAt(st.x), sill = sillAt(st.x), foot = footAt(st.x), h = top - .1 - sill
  const rows: [number, number][] = [[sill, .03], [sill + h * .12, .0075], [sill + h * .35, -.004], [sill + h * .7, -.007], [top - .1, 0]]
  for (let i = 1; i <= SHOULDER; i++) { const a = i / SHOULDER * Math.PI / 2; rows.push([top - .1 + .1 * Math.sin(a), .05 * (1 - Math.cos(a))]) }
  if (foot <= sill) return rows
  // Where the skin would be at the height of the opening's edge.
  let inward = 0
  for (let i = 1; i < rows.length; i++) if (foot <= rows[i][0]) {
    inward = rows[i - 1][1] + (rows[i][1] - rows[i - 1][1]) * (foot - rows[i - 1][0]) / (rows[i][0] - rows[i - 1][0])
    break
  }
  return rows.map(row => row[0] < foot ? [foot, Math.max(inward, 0)] : row)
}
// A point of the body skin: station, row, side (1 near, -1 off).
export const skinAt = (st: Station, [y, inward]: [number, number], side: number, proud = 0): P3 =>
  [st.x - st.nx * (inward - proud), y, side * (st.z - st.nz * (inward - proud))]

// The paint picture is laid along the outline, so that it runs round the corners without a break.
export const SPAN = 7.2
const alongNose = (ring: Station[]) => ring.find(s => s.x > NOSE + CORNER + .05)!
export function paintU(ring: Station[], st: Station) {
  const first = alongNose(ring), last = [...ring].reverse().find(s => s.x < TAIL - CORNER - .05)!
  const x = st.along < first.along ? first.x - (first.along - st.along) : st.along > last.along ? last.x + (st.along - last.along) : st.x
  return x / SPAN + .5
}
export const SIDE_V = .625 / 1.6

// The skin itself, both sides, and the flat pressings that close the bonnet and the boot.
export function shell(k: Parts, paint: T.Material, ring: Station[]) {
  const rows = ring.map(profile), n = ring.length, m = rows[0].length
  for (const side of [1, -1]) {
    const at: number[] = [], uv: number[] = [], index: number[] = []
    ring.forEach((st, i) => rows[i].forEach(row => { at.push(...skinAt(st, row, side)); uv.push(paintU(ring, st), row[0] * SIDE_V) }))
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) {
      const a = i * m + j, b = a + m
      if (side > 0) index.push(a, b + 1, a + 1, a, b, b + 1)
      else index.push(a, a + 1, b + 1, a, b + 1, b)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(index)
    g.computeVertexNormals()
    k.add(g, paint)
  }
  // Bonnet and boot: ruled across the car between the two top edges, with a little crown. The stations across the
  // flat of the nose and tail are left out: the first corner station already spans the full width there.
  const across = 8
  const lid = (from: number, to: number, uvOf: UVOf) => {
    const at: number[] = [], index: number[] = [], picked = ring.map((st, i) => i).filter(i => i >= 5 && i < ring.length - 5 && ring[i].x >= from && ring[i].x <= to)
    for (const i of picked) for (let j = 0; j <= across; j++) {
      const [x, y, z] = skinAt(ring[i], rows[i][m - 1], 1), t = j / across * 2 - 1
      // The end rows follow the bow of the nose and tail in plan, so the lid meets the skin all the way across.
      const bow = i === 5 ? -.025 * (1 - t * t) : i === ring.length - 6 ? .02 * (1 - t * t) : 0
      // The crown dies away to the end of the lid, where it must sit down on the top of the nose or tail panel.
      const ease = T.MathUtils.smoothstep(Math.min(x - ring[5].x, ring[ring.length - 6].x - x), 0, .3)
      at.push(x + bow, y + .014 * (1 - t * t) * Math.min(1, z / .5) * ease, z * t)
    }
    for (let i = 0; i < picked.length - 1; i++) for (let j = 0; j < across; j++) {
      const a = i * (across + 1) + j, b = a + across + 1
      index.push(a, a + 1, b + 1, a, b + 1, b)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
    g.setIndex(index)
    g.computeVertexNormals()
    k.add(g, paint, { uv: uvOf })
  }
  // The lids take the red patch of the picture, seen from above.
  const red: UVOf = p => [.02 + (p.z + .85) / 1.7 * .46, .64 + ((Math.abs(p.x) - .9) / 1.5) * .34]
  lid(NOSE - 1, COWL + .001, red)
  lid(DECK - .001, TAIL + 1, red)
}

// A moulding swept along part of the outline. shape gives [out from the skin, height] round its section; lift moves
// the whole section up or down at each station (for a strip that follows the waist).
export function sweep(k: Parts, m: T.Material, path: { st: Station, side: number }[], shape: [number, number][], color: string,
  lift: (st: Station) => number = () => 0, capped = true) {
  const at: number[] = [], index: number[] = [], c = shape.length
  for (const { st, side } of path) for (const [out, y] of shape) at.push(st.x + st.nx * out, y + lift(st), side * (st.z + st.nz * out))
  // Which way the faces must wind depends on which way the path runs past the skin.
  const p0 = path[0], p1 = path[1], dx = p1.st.x - p0.st.x, dz = p1.side * p1.st.z - p0.side * p0.st.z
  const flip = p0.side * p0.st.nz * dx - p0.st.nx * dz > 0
  const tri = (a: number, b: number, d: number) => flip ? index.push(a, d, b) : index.push(a, b, d)
  for (let i = 0; i < path.length - 1; i++) for (let j = 0; j < c; j++) {
    const a = i * c + j, b = i * c + (j + 1) % c
    tri(a, b, b + c); tri(a, b + c, a + c)
  }
  if (capped) for (const end of [0, path.length - 1]) for (let j = 1; j < c - 1; j++) {
    const o = end * c
    if (end) tri(o, o + j + 1, o + j); else tri(o, o + j, o + j + 1)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  k.add(g, m, { color })
}

// A path round one end of the car, from the off side to the near side, reaching `reach` metres back along each flank.
export function roundEnd(ring: Station[], nose: boolean, reach: number) {
  const total = ring[ring.length - 1].along
  const half = ring.filter(s => nose ? s.along <= reach : total - s.along <= reach)
  const near = half.map(st => ({ st, side: 1 })), off = half.slice(nose ? 1 : 0, nose ? undefined : -1).map(st => ({ st, side: -1 }))
  return nose ? [...off.reverse(), ...near] : [...near, ...off.reverse()]
}
// A path along one flank between two stations of x, left out where a wheel opening cuts it at that height.
export function alongFlank(ring: Station[], side: number, from: number, to: number, y: number) {
  const runs: { st: Station, side: number }[][] = [[]]
  for (const st of ring) {
    if (st.x < from || st.x > to || st.x < NOSE + CORNER || st.x > TAIL - CORNER) continue
    if (footAt(st.x) > y - .02) { if (runs[runs.length - 1].length) runs.push([]); continue }
    runs[runs.length - 1].push({ st, side })
  }
  return runs.filter(r => r.length > 1)
}
