import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { suspend } from '../../../../engine/cloth'
import type { XYZ } from '../../../../engine/objects'
import { cloth, flower, plain, worn } from '../../household/cloth/print'

// Washing threaded and folded on poles that run along X. Each piece is a garment with rolled hems and its own
// folds; its top follows the pole and the rest sways (engine/cloth.ts).

export const dyes = {
  white: () => plain('#d8d3c4'),
  navy: () => plain('#3d4a66'),
  khaki: () => plain('#93815a'),
  rose: () => plain('#a4564c'),
  stripe: () => cloth('roof-stripe', 256, 256, (c, r) => {
    c.fillStyle = '#c3ccd2'; c.fillRect(0, 0, 256, 256)
    for (let x = 0; x < 256; x += 32) { c.fillStyle = '#4f6e8e'; c.fillRect(x, 0, 9, 256); c.fillRect(x + 16, 0, 2, 256) }
    worn(c, r, 256, 256, .6)
  }),
  towel: () => cloth('roof-towel', 256, 256, (c, r) => {
    c.fillStyle = '#d8cfb6'; c.fillRect(0, 0, 256, 256)
    for (const y of [24, 40, 204, 220]) { c.fillStyle = '#a8443a'; c.fillRect(0, y, 256, 8) }
    worn(c, r, 256, 256, .8)
  }),
  floral: () => cloth('roof-floral', 256, 256, (c, r) => {
    c.fillStyle = '#5f7f78'; c.fillRect(0, 0, 256, 256)
    for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) flower(c, x * 64 + 16 + (y % 2) * 30, y * 64 + 26 + r() * 8, 10, '#dccbb0', '#a2503e')
    worn(c, r, 256, 256, .5)
  }),
  sheet: () => cloth('roof-sheet', 512, 512, (c, r) => {
    c.fillStyle = '#d3ccb8'; c.fillRect(0, 0, 512, 512)
    for (let at = 0; at < 512; at += 64) {
      c.fillStyle = 'rgba(94,128,140,.34)'; c.fillRect(at, 0, 14, 512); c.fillRect(0, at, 512, 14)
      c.fillStyle = 'rgba(150,82,70,.4)'; c.fillRect(at + 32, 0, 3, 512); c.fillRect(0, at + 32, 512, 3)
    }
    worn(c, r, 512, 512, 1.4)
  }),
}
export type Dye = keyof typeof dyes

// The dye for hung washing: its print repeats down a long drop, and each point carries the shade of its fold and
// the damp that has drained to the hem. A copy, so other users of the dye are not changed.
const hungDyes = new Map<Dye, T.MeshStandardMaterial>()
function hungDye(dye: Dye) {
  let material = hungDyes.get(dye)
  if (!material) {
    material = dyes[dye]().clone()
    material.vertexColors = true
    const map = material.map!.clone()
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.needsUpdate = true
    material.map = map
    hungDyes.set(dye, material)
  }
  return material
}

type At = (u: number, v: number) => XYZ
// 1 is clean cloth in the open; less is darker.
type Shade = (u: number, v: number) => number
// A surface of cloth: at(u, v) over a unit square, w and h its size in metres for the weave and the print.
type Surface = { at: At, distance?: (v: number) => number, w: number, h: number, shade: Shade }

const tint = (k: number): XYZ => [k, k * (.985 + .015 * k), k * (.94 + .06 * k)]
const clamp = (v: number) => T.MathUtils.clamp(v, 0, 1)

function sheet({ at, w, h, shade, distance }: Surface, cols: number, rows: number) {
  const position: number[] = [], uv: number[] = [], color: number[] = [], index: number[] = []
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const u = i / cols, v = j / rows
      position.push(...at(u, v))
      uv.push(u * w / .6, 1 - (distance ? distance(v) : v * h) / .6)
      color.push(...tint(shade(u, v)))
      if (i && j) {
        const a = j * (cols + 1) + i
        index.push(a - cols - 2, a - 1, a, a - cols - 2, a, a - cols - 1)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

// A rolled and stitched hem (or a raised seam) along a straight run of the surface's own u, v.
function hem({ at, w, h, shade }: Surface, from: [number, number], to: [number, number], radius = .0028, steps = 24) {
  const place = (t: number): [number, number] => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]
  const curve = new T.CatmullRomCurve3(Array.from({ length: steps + 1 }, (_, i) => new T.Vector3(...at(...place(i / steps)))))
  const geometry = new T.TubeGeometry(curve, steps, radius, 5)
  const uv = geometry.getAttribute('uv') as T.BufferAttribute, color: number[] = []
  for (let i = 0; i <= steps; i++) {
    const [u, v] = place(i / steps)
    for (let j = 0; j <= 5; j++) {
      uv.setXY(i * 6 + j, u * w / .6, 1 - v * h / .6)
      // The stitched roll is a little more worn and grubby than the flat of the cloth.
      color.push(...tint(shade(u, v) * .9))
    }
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  return geometry
}

// One draw for each garment.
function sewn(dye: Dye, parts: T.BufferGeometry[]) {
  return new T.Mesh(mergeGeometries(parts), hungDye(dye))
}

// Vertical folds that deepen towards the hem.
const fold = (u: number, v: number, seed: number, deep: number) =>
  deep * Math.min(1, v * 1.6) * (Math.sin(u * 14 + seed) * .7 + Math.sin(u * 31 - seed * 2 + v * 3) * .3)
// Small creases left by wringing.
const crease = (u: number, v: number, seed: number) => .0035 * Math.sin(u * 23 + v * 19 + seed) * Math.sin(v * 31 - u * 9)

// Folded over one or two poles. path lists [y, z] from the front hem over the top to the back hem. across gives the
// place along the pole for u and the drop below the top, for a piece that is not a plain rectangle.
export function draped(g: T.Group, dye: Dye, x: number, wide: number, path: [number, number][], seed: number, deep = .018,
  across = (u: number, drop: number) => x + (u - .5) * wide * (1 - .05 * Math.sin(Math.min(1, drop * 1.6) * Math.PI))) {
  const points = path.map(([y, z]) => new T.Vector2(z, y))
  const runs = points.map((p, i) => i ? p.distanceTo(points[i - 1]) : 0)
  const length = runs.reduce((sum, run) => sum + run, 0)
  const high = Math.max(...path.map(p => p[0])), top = path.findIndex(p => p[0] === high)
  const apex = runs.slice(0, top + 1).reduce((sum, run) => sum + run, 0)
  const along = (v: number) => {
    let far = v * length, i = 1
    while (i < points.length - 1 && far > runs[i]) far -= runs[i++]
    return points[i - 1].clone().lerp(points[i], Math.min(1, far / runs[i]))
  }
  // Folds differ front and back; they change over at the top, where they have no depth.
  const folds = (u: number, v: number, drop: number) => fold(u, drop * 2, seed + (v * length > apex ? 2 : 0), deep)
  const face: Surface = {
    w: wide, h: length,
    at: (u, v) => {
      const p = along(v), drop = high - p.y, loose = Math.min(1, drop * 5)
      const side = Math.abs(2 * u - 1) ** 6, end = Math.max(0, 1 - Math.min(v, 1 - v) * 14)
      return [across(u, drop) + Math.sin(drop * 9 + seed) * .006 + side * loose * .004 * Math.sin(drop * 43 + seed),
        // The hems hang unevenly and the corners drag.
        p.y - Math.sin(u * 7 + seed) * .012 * drop - (u - .5) * .025 * drop
          + end * loose * (.006 * Math.sin(u * 19 + seed) + .003 * Math.sin(u * 47 - seed) - .012 * (2 * u - 1) ** 4),
        p.x + folds(u, v, drop) + loose * (crease(u, v * length * 1.6, seed) + side * .009 * Math.sin(drop * 17 + seed))]
    },
    shade: (u, v) => {
      const drop = high - along(v).y, outward = (v * length > apex ? -1 : 1) * folds(u, v, drop)
      return 1 - .2 * clamp(-outward / deep) - .16 * clamp((drop - .25) / .4)
    },
  }
  const long = Math.ceil(length * 60), broad = Math.ceil(wide * 70)
  const mesh = sewn(dye, [sheet(face, Math.ceil(wide * 55), Math.ceil(length * 48)),
    hem(face, [0, 0], [1, 0], .0032, broad), hem(face, [0, 1], [1, 1], .0032, broad),
    hem(face, [0, 0], [0, 1], .0024, long), hem(face, [1, 0], [1, 1], .0024, long),
    // The second row of stitching above each end.
    hem(face, [0, .022 / length], [1, .022 / length], .0014, broad), hem(face, [0, 1 - .022 / length], [1, 1 - .022 / length], .0014, broad)])
  g.add(mesh)
  suspend(mesh, wide, length, .07, .014)
}

// A short-sleeved shirt with the pole run in at one cuff and out at the other. y and z are the pole's.
export function threadedShirt(g: T.Group, dye: Dye, x: number, y: number, z: number, wide: number, long: number, seed: number) {
  const shirt = new T.Group(), parts: T.BufferGeometry[] = []
  // Reserve the last four rows for the turned edge. The seam and lip are
  // part of the cloth, so they move with it and the print runs across both.
  const rows = 32, arm = 4 / rows, cols = 28
  const edge = (v: number, count: number) => Math.max(0, 4 - (1 - v) * count)
  const roll = (row: number) => .0016 * Math.sin(row * Math.PI / 2) ** 2
  const drop = (v: number) => {
    const row = edge(v, rows)
    return row ? long - .005 * (4 - row) : (long - .02) * v * rows / (rows - 4)
  }
  const body = (side: number, u: number, v: number): XYZ => {
    const across = u - .5, neck = Math.max(0, 1 - Math.abs(across) / .17)
    const t = drop(v) / long, flare = 1 - .1 * Math.sin(t * Math.PI) + .04 * t
    const loose = T.MathUtils.smoothstep(t, .86, 1)
    const ripple = Math.sin(37 * u + seed + side) + .5 * Math.sin(65 * u - seed)
    const tail = loose * (.004 * ripple + .019 * (2 * across) ** 4)
    const depth = .027 + .012 * Math.sin(t * Math.PI) * Math.sin(u * Math.PI)
    return [x + across * wide * flare,
      y + .024 - Math.abs(across) * .06 - neck * side * .016 - t * long + Math.sin(u * 9 + seed) * .012 * t + tail,
      z + side * (depth + roll(edge(v, rows)) + loose * .003 * ripple) + fold(u, t, seed + side, .016)
        + Math.min(1, t * 5) * crease(u, t, seed + side)]
  }
  for (const side of [1, -1]) {
    const panel: Surface = { w: wide, h: long, distance: drop, at: (u, v) => body(side, u, v),
      shade: (u, v) => 1 - .18 * clamp(-side * fold(u, drop(v) / long, seed + side, .016) / .016)
        - .14 * clamp((v - .6) / .4) - .09 * clamp(1 - Math.abs(edge(v, rows) - 2)) }
    parts.push(sheet(panel, cols, rows), hem(panel, [.33, 0], [.67, 0], .0036, 12))
  }
  const yoke: Surface = { w: wide, h: .08, shade: () => 1, at: (u, t) => {
    const front = body(1, u, 0), back = body(-1, u, 0), level = T.MathUtils.lerp(front[1], back[1], t)
    return [front[0], level + Math.sin(t * Math.PI) * Math.max(.004, y + .024 - level), z + Math.cos(t * Math.PI) * .027]
  } }
  parts.push(sheet(yoke, cols, 8))
  for (const u of [0, 1]) {
    const s = u ? 1 : -1
    const side: Surface = { w: .06, h: long, distance: v => drop(arm + v * (1 - arm)),
      shade: () => .78, at: (t, v) => {
      const front = body(1, u, arm + v * (1 - arm)), back = body(-1, u, arm + v * (1 - arm))
      return [front[0] - s * Math.sin(t * Math.PI) * .012,
        T.MathUtils.lerp(front[1], back[1], t), T.MathUtils.lerp(front[2], back[2], t)]
    } }
    parts.push(sheet(side, 8, rows - 4))
    // Walk the exact boundary vertices around the armhole, starting at
    // the front shoulder. Both panels and the sleeve share this cut.
    const root = (i: number) => {
      if (i <= 4) return body(1, u, i / rows)
      if (i <= 12) return side.at((i - 4) / 8, 0)
      if (i <= 16) return body(-1, u, (16 - i) / rows)
      return yoke.at(u, (24 - i) / 8)
    }
    const reach = wide * .2 + .036, phase = seed + 2 * s
    const runAt = (v: number) => Math.min((reach - .016) * v * 1.4, reach - .004 * (1 - v) * 14)
    const sleeve: Surface = { w: .24, h: reach, distance: runAt,
      shade: (t, v) => .95 - .23 * Math.max(0, Math.sin(2 * Math.PI * t - Math.PI / 6))
        - .12 * (1 - v) - .1 * clamp(1 - Math.abs(edge(v, 14) - 2)) + .05 * v ** 8,
      at: (t, v) => {
        const i = Math.round(t * 24), start = root(i)
        // A rounded crown on the bamboo and a loose, twisted fold below.
        const a = i <= 16 ? i * Math.PI / 16 : Math.PI + (i - 16) * Math.PI / 8
        const under = Math.max(0, Math.sin(a)), row = edge(v, 14)
        const wave = Math.sin(5 * a + phase) + .45 * Math.sin(9 * a - phase)
        const run = runAt(v)
        const f = run / reach, pleat = .004 * Math.sin(3 * a + 9 * f + phase) * under
        const radius = .028 + roll(row) + pleat
        const endY = y - Math.sin(a) * (.024 + .044 * under) + under * (.004 * wave - roll(row))
        const endZ = z + Math.cos(a) * radius + under * (.006 * s + .003 * wave)
        return [T.MathUtils.lerp(start[0], x + s * (wide / 2 + reach - .014 * under + .003 * wave), f),
          T.MathUtils.lerp(start[1], endY, f), T.MathUtils.lerp(start[2], endZ, f)]
      } }
    parts.push(sheet(sleeve, 24, 14))
  }
  // A point on the shirt front at a place across and a height, lifted clear of it: for what is sewn on.
  const on = (across: number, high: number, lift: number): XYZ => {
    // Follow both the curved waist and the uneven drop beneath the neck.
    let u = .5 + across / wide, v = 0
    for (let pass = 0; pass < 3; pass++) {
      const d = clamp((drop(v) + body(1, u, v)[1] - high) / long) * long
      v = d <= long - .02 ? d / (long - .02) * (rows - 4) / rows : 1 - (long - d) / (.005 * rows)
      u = .5 + across / (wide * (1 - .1 * Math.sin(d / long * Math.PI) + .04 * d / long))
    }
    return [x + across, high, body(1, u, v)[2] + lift]
  }
  const neck = body(1, .5, 0)[1]
  // The turned-down collar.
  for (const s of [-1, 1]) {
    const collar: Surface = { w: .07, h: .05, shade: () => 1, at: (u, v) => {
      const across = s * (.004 + u * .058 + v * .012)
      return on(across, body(1, .5 + across / wide, 0)[1] + .002 - v * (.052 - u * .024), .0045 + v * .005)
    } }
    parts.push(sheet(collar, 6, 5), hem(collar, [0, 1], [1, 1], .0018, 8), hem(collar, [1, 0], [1, 1], .0018, 6),
      hem(collar, [0, 0], [0, 1], .0018, 6))
  }
  const opening = neck - body(1, .5, 1)[1] - .023
  const placket: Surface = { w: .03, h: opening, shade: () => .97, at: (u, v) => on((u - .5) * .028, neck - v * opening, .0024) }
  parts.push(sheet(placket, 2, 24), hem(placket, [0, 0], [0, 1], .0012, 32), hem(placket, [1, 0], [1, 1], .0012, 32))
  // A breast pocket, pointed at the foot.
  const pocket: Surface = { w: .07, h: .08, shade: () => .96, at: (u, v) =>
    on(.032 + u * .068, neck - .1 - v * (.07 + .016 * (1 - Math.abs(2 * u - 1))), .0028) }
  parts.push(sheet(pocket, 8, 8), hem(pocket, [0, 0], [1, 0], .0022, 8), hem(pocket, [0, 0], [0, 1], .0012, 10),
    hem(pocket, [1, 0], [1, 1], .0012, 10), hem(pocket, [0, 1], [.5, 1], .0012, 6), hem(pocket, [.5, 1], [1, 1], .0012, 6))
  shirt.add(sewn(dye, parts))
  for (let i = 0; i < 5; i++) {
    const button = new T.Mesh(new T.CylinderGeometry(.0065, .007, .003, 10).rotateX(Math.PI / 2), plain('#e8e2d0'))
    button.position.set(...on(0, neck - .045 - i * (long - .12) / 4, .0045))
    shirt.add(button)
  }
  g.add(shirt)
  suspend(shirt, wide, long, .075, .014)
}

// Trousers hung over the pole by the waist, both legs falling in front with the seat behind. y and z are the pole's.
export function hungTrousers(g: T.Group, dye: Dye, x: number, y: number, z: number, wide: number, long: number, seed: number) {
  for (const s of [-1, 1]) {
    const hem = long + (s > 0 ? .012 : 0)
    draped(g, dye, x, wide / 2,
      [[y - hem, z + .07], [y - .03, z + .033], [y + .012, z + .022], [y + .023, z], [y + .012, z - .022], [y - .03, z - .03], [y - .16, z - .036]],
      seed + s, .009, (u, drop) => {
        // The legs meet at the seat and part below the crotch, tapering to the cuffs.
        const part = T.MathUtils.smoothstep(drop, .12, long * .8)
        const inner = .009 + .022 * part, outer = wide / 2 - .026 * part
        return x + s * T.MathUtils.lerp(inner, outer, s > 0 ? u : 1 - u)
      })
  }
}
