import * as T from 'three'
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { lightGraphics } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'
import { fbm, noise } from './index'

// A broken cast concrete slab: its geometry and the two materials it takes. The slab's one material holds an
// atlas, the weathered top above and the broken face below, so a placed piece stays a single draw.

const smooth = T.MathUtils.smoothstep
// Metres of slab top that one width of the atlas covers, and repeats of the broken face in a metre.
const SPAN = 1.15, FACE = 3

type Point = [x: number, z: number]
// A corner of a fragment's outline, and whether the edge leaving it is a crack shared with a neighbour.
type Corner = { at: Point, crack: boolean }

// Value noise joined by straight runs, so that a line it bends turns at sharp corners, as a break does.
function kink(x: number, y: number) {
  const i = Math.floor(x), k = Math.floor(y), u = x - i, v = y - k
  const at = (a: number, b: number) => noise(i + a, k + b)
  return T.MathUtils.lerp(T.MathUtils.lerp(at(0, 0), at(1, 0), u), T.MathUtils.lerp(at(0, 1), at(1, 1), u), v)
}

// A thick plate heaved out of the floor and broken where it lies. Its outline is a few straight breaks with a corner
// gone, and cracks cut it into fragments that still fit each other, each settled and tipped its own way. The broken
// sides stand nearly upright in flat planes and ledges under a sharp arris, the trowelled skin has flaked
// away along it in places, and black silt is banked against the foot. It lies on y = 0 as built: do not tip it afterwards.
// `undercut` hollows the foot of the side towards +Z, for a piece wedged up clear of the floor.
export function brokenPlate(wide: number, long: number, high: number, seed: number, undercut = 0) {
  const r = random(seed)
  // Room inside the given size for the leaning faces and the silt.
  const margin = Math.min(.034, high * .6, wide * .2, long * .2)
  const w = wide / 2 - margin, d = long / 2 - margin
  const gone = Math.floor(r() * 4)
  const outline: Corner[] = []
  const around: Point[] = [[1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1]]
  around.forEach(([x, z], i) => {
    const corner = i % 2 === 0, inward = corner ? r() * .13 : r() * r() * .2
    const slide = corner ? 0 : (r() - .5) * .7
    const at: Point = [(x || slide) * w * (x ? 1 - inward : 1), (z || slide) * d * (z ? 1 - inward : 1)]
    if (corner && i / 2 === gone) {
      // The missing corner: a break from one side to the next.
      const before = around[(i + 7) % 8], after = around[(i + 1) % 8]
      for (const [nx, nz] of [before, after]) {
        const far = .3 + r() * .3
        outline.push({ at: [at[0] + (nx - x) * w * far, at[1] + (nz - z) * d * far], crack: false })
      }
    } else outline.push({ at, crack: false })
  })

  // The main crack runs across the short way, and a big piece has lost a second corner along another.
  let fragments = [outline]
  const gap = .011 + r() * .008
  if (wide * long > .05) {
    const along = wide < long, turn = (r() - .5) * .8 + (along ? Math.PI / 2 : 0)
    fragments = split(outline, [(r() - .5) * w * .5, (r() - .5) * d * .4], [Math.cos(turn), Math.sin(turn)], gap)
  }
  if (wide * long > .2) {
    const big = fragments[0], sx = r() < .5 ? -1 : 1, sz = r() < .5 ? -1 : 1
    const [cx, cz] = middle(big)
    const reach = big.reduce((best, c) => (c.at[0] - cx) * sx + (c.at[1] - cz) * sz > (best[0] - cx) * sx + (best[1] - cz) * sz ? c.at : best, [cx, cz] as Point)
    const from: Point = [cx + (reach[0] - cx) * .35, cz + (reach[1] - cz) * .35]
    fragments.splice(0, 1, ...split(big, from, [-sz * Math.SQRT1_2, sx * Math.SQRT1_2], gap * .8))
  }

  // Concrete parts round its stones. One warp of the plan kinks every line, so the two sides of a crack still fit.
  const warp = (x: number, z: number): Point => [
    x + (kink(x * 17 + seed, z * 17) - .5) * .026 + (kink(x * 48, z * 48 + seed) - .5) * .009,
    z + (kink(x * 17, z * 17 + seed + 7) - .5) * .026 + (kink(x * 48 + seed, z * 48 + 3) - .5) * .009,
  ]
  const parts: T.BufferGeometry[] = []
  fragments.forEach((fragment, n) => {
    // The first piece keeps its height; the others have dropped, and each leans a little.
    const settle = n ? high * (.1 + r() * .25) : 0
    const tip: Point = [(r() - .5) * high * .4, undercut && !n ? high * .24 : (r() - .5) * high * .4]
    parts.push(...fragmentOf(fragment, high - settle, tip, seed + n * 13, undercut, warp))
  })
  return mergeGeometries(parts)!
}

function middle(shape: Corner[]): Point {
  return [shape.reduce((s, c) => s + c.at[0], 0) / shape.length, shape.reduce((s, c) => s + c.at[1], 0) / shape.length]
}

// Cuts an outline along the line through `from` running `way`, and draws the two halves `gap` apart. The larger
// comes first.
function split(shape: Corner[], from: Point, way: Point, gap: number): Corner[][] {
  const nx = -way[1], nz = way[0]
  const halves = [1, -1].map(side => {
    const far = (p: Point) => ((p[0] - from[0]) * nx + (p[1] - from[1]) * nz) * side
    const kept: Corner[] = []
    shape.forEach((a, i) => {
      const b = shape[(i + 1) % shape.length], fa = far(a.at), fb = far(b.at)
      if (fa >= 0) kept.push(a)
      if ((fa >= 0) === (fb >= 0)) return
      const t = fa / (fa - fb)
      // Leaving the half, the edge turns along the crack.
      kept.push({ at: [a.at[0] + (b.at[0] - a.at[0]) * t, a.at[1] + (b.at[1] - a.at[1]) * t], crack: fa >= 0 ? true : a.crack })
    })
    return kept.map(c => ({ at: [c.at[0] + nx * side * gap / 2, c.at[1] + nz * side * gap / 2] as Point, crack: c.crack }))
  }).filter(half => half.length > 2)
  const size = (shape: Corner[]) => Math.abs(shape.reduce((sum, a, i) => {
    const b = shape[(i + 1) % shape.length]
    return sum + a.at[0] * b.at[1] - b.at[0] * a.at[1]
  }, 0))
  return halves.sort((a, b) => size(b) - size(a))
}

type Vertex = { x: number, y: number, z: number, u: number, v: number, c: [number, number, number] }

// One fragment: its top, its broken sides and the silt against them.
function fragmentOf(shape: Corner[], high: number, tip: Point, seed: number, undercut: number, warp: (x: number, z: number) => Point) {
  // Points this far apart round the rim and across the top. Things laid on a slab read its height from them.
  const step = lightGraphics ? .03 : .013
  const [mx, mz] = middle(shape)
  const rim: { x: number, z: number, nx: number, nz: number, s: number, crack: boolean }[] = []
  let run = 0
  const out = (a: Point, b: Point): Point => {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    return [(b[1] - a[1]) / length, (a[0] - b[0]) / length]
  }
  shape.forEach((corner, i) => {
    const a = corner.at, b = shape[(i + 1) % shape.length].at, before = shape[(i + shape.length - 1) % shape.length]
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]), count = Math.max(1, Math.round(length / step))
    const here = out(a, b), last = out(before.at, a)
    for (let k = 0; k < count; k++) {
      const t = k / count
      let [nx, nz] = here
      if (!k) { const m = Math.hypot(nx + last[0], nz + last[1]) || 1; nx = (nx + last[0]) / m; nz = (nz + last[1]) / m }
      rim.push({ x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, nx, nz, s: run + length * t, crack: corner.crack || (!k && before.crack) })
    }
    run += length
  })

  const half = Math.max(...rim.map(p => Math.hypot(p.x - mx, p.z - mz)))
  // The highest corner stands at `high`. No part of a thin piece sinks into the paving.
  const level = (x: number, z: number) =>
    Math.max(.012, high - Math.abs(tip[0]) - Math.abs(tip[1]) + tip[0] * (x - mx) / half + tip[1] * (z - mz) / half)
  // Where the trowelled skin has flaked off and left the stones bare: along the broken edges, where it is weakest.
  const bare = (x: number, z: number, edge: number) =>
    edge > .03 ? 0 : smooth(fbm(x * 9 + seed, z * 9) + .24 * noise(x * 41, z * 41 + seed) - .12 + .1 * (1 - smooth(edge, 0, .03)), .67, .69)
  // How far the lip has spalled back at each point of the rim.
  // Mostly a sharp arris, with a few short chips knocked out of it.
  const bite = rim.map(p => .001 + kink(p.s * 38 + seed, 1) * .003 + smooth(kink(p.s * 17, seed), .62, .72) * .013)
  const lip = rim.map((p, i) => ({ x: p.x - p.nx * bite[i], z: p.z - p.nz * bite[i] }))

  const top = (x: number, z: number, edge: number): Vertex => {
    const flaked = bare(x, z, edge)
    const worn = (fbm(x * 6 + seed, z * 6) - .5) * .004 + (noise(x * 34, z * 34 + seed) - .5) * .0022
    const pit = smooth(noise(x * 55 + seed, z * 55), .74, .86)
    const y = level(x, z) + worn - flaked * .0045 - pit * .0028
    // Damp patches, trodden pale in the middle, silt and brown water stain lying round the edges.
    let shade = .74 + .42 * smooth(fbm(x * 5 + seed, z * 5), .32, .68)
    shade *= 1 - .4 * pit
    const dirt = (1 - smooth(edge, .008, .07)) * smooth(fbm(x * 14, z * 14 + seed), .3, .62)
    const stain = smooth(fbm(x * 3.1 + 5, z * 3.1 + seed), .52, .7)
    shade *= 1 - .42 * dirt - .22 * stain
    // The fresh chipped rim.
    shade *= 1 + .4 * (1 - smooth(edge, .002, .012)) * smooth(noise(x * 24, z * 24 + seed), .52, .72)
    shade *= 1 + .12 * flaked
    const brown = Math.min(1, dirt + stain)
    return { x, y, z, u: x / SPAN * (seed % 2 ? -1 : 1) + .5, v: .27 + (z / SPAN + .5) * .72, c: [shade, shade * (1 - .07 * brown), shade * (1 - .17 * brown)] }
  }
  // The top is filled with small even triangles from the lip inward. Rings drawn towards the middle folded over one
  // another wherever a corner of the outline turned back. It is filled after the warp, which would otherwise turn
  // the thinnest triangles over.
  const edgeAt = lip.map(p => warp(p.x, p.z))
  const head = edgeAt.map(([x, z]) => top(x, z, 0))
  const { points, triangles } = fill(edgeAt, step)
  const vertices = points.map(([x, z], i) => i < lip.length ? head[i]
    : top(x, z, Math.sqrt(edgeAt.reduce((d, p) => Math.min(d, (p[0] - x) ** 2 + (p[1] - z) ** 2), 9))))
  const upper = mesh(vertices, triangles.flat(), false)
  const edgeFrom = (x: number, z: number) => Math.sqrt(edgeAt.reduce((d, p) => Math.min(d, (p[0] - x) ** 2 + (p[1] - z) ** 2), 9))

  // The broken face. `u` runs from 0 at the foot to 1 at the lip.
  const face = (i: number, u: number): Vertex => {
    const p = rim[i], lipAt = head[i], y = lipAt.y * u
    // Stones stand proud of the break and leave hollows beside them.
    const stones = cells(p.s / .022 + seed, y / .016) * .008 + (noise(p.s * 90, y * 130 + seed) - .5) * .0025
    // The break runs in flat planes a few centimetres long, and part way down many of them step out to a ledge.
    const plane = (kink(p.s * 24 + seed, 4) - .5) * .016
    const ledge = u < .3 + .4 * kink(p.s * 13, seed + 9) ? smooth(kink(p.s * 9 + seed, 11), .4, .6) * .009 : 0
    const rough = p.crack ? (stones + plane * .5) * .4 : stones + plane + ledge
    const lean = p.crack ? 0 : high * (.05 + .3 * kink(p.s * 11 + seed, 2))
    const hollow = undercut && p.nz > .55 ? undercut * smooth(p.nz, .55, .85) : 0
    const below = 1 - smooth(u, .1, .8)
    const offset = u >= 1 ? -bite[i] : u > .8 ? -bite[i] * .15 + rough * .7 : rough + (hollow ? -hollow * below : lean * (1 - u / .8))
    // A thin pale skin over darker stone and mortar, black with silt at the foot.
    const shade = u >= 1 ? lipAt.c[0] : (u > .8 ? .78 + .5 * smooth(noise(p.s * 14 + seed, 7), .3, .7) : .55 + .55 * smooth(u, .05, .55)) * (.88 + .24 * noise(p.s * 45, y * 90 + seed))
    const silt = 1 - smooth(u, .08, .45)
    return {
      x: p.x + p.nx * offset, y, z: p.z + p.nz * offset,
      // The stones run level along the break, at one scale round the whole fragment.
      u: p.s * FACE, v: .006 + T.MathUtils.clamp((y - offset + .035) * FACE * .6, 0, .23),
      c: [shade, shade * (1 - .03 * silt), shade * (1 - .08 * silt)],
    }
  }
  // Bend the break before computing its flat normals. The lip shares the exact edge of the finished top.
  const bend = (p: Vertex) => {
    const [x, z] = warp(p.x, p.z)
    return { ...p, x, z }
  }
  const rows = [.9, .8, .6, .42, .26, .12, 0].map(u => rim.map((_, i) => bend(face(i, u))))
  const crest = head.map(({ x, z }, i) => ({ ...face(i, 1), x, z }))
  const sides = build([crest, ...rows], true)

  // Where the run round the rim comes back to its start, carry the picture on instead of winding it back.
  const uv = sides.attributes.uv, round = run * FACE
  for (let i = 0; i < uv.count; i += 3) {
    const far = Math.max(uv.getX(i), uv.getX(i + 1), uv.getX(i + 2))
    for (let k = i; k < i + 3; k++) if (far - uv.getX(k) > round / 2) uv.setX(k, uv.getX(k) + round)
  }

  // Silt and grit banked against the outer sides, thick in places and gone in others.
  const bank = (i: number, far: number): Vertex => {
    // Start on an actual row of the broken face and taper to the same base as the slab.
    const p = rim[i], foot = rows[rows.length - 2][i]
    const out = far * (.004 + .021 * noise(p.s * 9, seed + 2) ** 2)
    const base = rows[rows.length - 1][i]
    const x = T.MathUtils.lerp(foot.x, base.x, far) + p.nx * out
    const z = T.MathUtils.lerp(foot.z, base.z, far) + p.nz * out
    const shade = .2 + .25 * noise(x * 90, z * 90)
    return { x, y: foot.y * (1 - far), z, u: 0, v: 0, c: [shade, shade * .94, shade * .85] }
  }
  const banked = [0, .45, 1].map(far => rim.map((_, i) => bank(i, far)))
  const silt = build(banked, true, i => !rim[i].crack && !rim[(i + 1) % rim.length].crack && !(undercut && rim[i].nz > .55))

  // Where the skin is gone the picture of the broken stone shows.
  layStones(upper, (x, z, deep) => bare(x, z, edgeFrom(x, z)) > .5 || deep > .0042, level)
  layStones(silt)
  return [upper, sides, silt]
}

// Lays the picture of the broken stone on each triangle from the side it looks to most, at one scale both ways so
// that nothing is streaked. It is folded to and fro to stay within its strip of the atlas. `keep` picks the
// triangles by where they lie and how far they are sunk under `level`.
function layStones(geo: T.BufferGeometry, keep?: (x: number, z: number, deep: number) => boolean, level?: (x: number, z: number) => number) {
  const at = geo.attributes.position, uv = geo.attributes.uv
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3()
  for (let i = 0; i < at.count; i += 3) {
    a.fromBufferAttribute(at, i); b.fromBufferAttribute(at, i + 1); c.fromBufferAttribute(at, i + 2)
    if (keep) {
      const deep = Math.min(...[a, b, c].map(p => level!(p.x, p.z) - p.y))
      if (!keep((a.x + b.x + c.x) / 3, (a.z + b.z + c.z) / 3, deep)) continue
    }
    const n = new T.Vector3().subVectors(c, b).cross(new T.Vector3().subVectors(a, b))
    const flat = Math.abs(n.y) > Math.max(Math.abs(n.x), Math.abs(n.z))
    ;[a, b, c].forEach((p, k) => {
      const across = !flat && Math.abs(n.x) > Math.abs(n.z) ? p.z : p.x
      const fold = (((flat ? p.z : p.y + .01) * FACE) % .46 + .46) % .46
      uv.setXY(i + k, across * FACE, .006 + (fold > .23 ? .46 - fold : fold))
    })
  }
}

// Joins rows of points round a fragment, the first row the innermost or highest. `hard` gives every triangle its
// own normal, so that a break reads as little flat planes.
function build(loops: Vertex[][], hard: boolean, keep: (i: number) => boolean = () => true) {
  const n = loops[0].length, index: number[] = []
  for (let k = 0; k < loops.length - 1; k++) for (let i = 0; i < n; i++) {
    if (!keep(i)) continue
    const a = k * n + i, b = k * n + (i + 1) % n
    index.push(a, b, a + n, b, b + n, a + n)
  }
  return mesh(loops.flat(), index, hard)
}

function mesh(all: Vertex[], index: number[], hard: boolean) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(all.flatMap(p => [p.x, p.y, p.z]), 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(all.flatMap(p => [p.u, p.v]), 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(all.flatMap(p => p.c), 3))
  geo.setIndex(index)
  if (!hard) geo.computeVertexNormals()
  const out = geo.toNonIndexed()
  if (hard) out.computeVertexNormals()
  return out
}

type Triangle = [number, number, number]

// Fills an outline with small even triangles: points spaced about `step` apart are dropped into it one at a time.
// The outline's own points come first.
function fill(outline: Point[], step: number) {
  const points = outline.slice()
  const turn = (a: Point, b: Point, c: Point) => (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1])
  // Every triangle faces upward.
  const facing = (a: number, b: number, c: number): Triangle => turn(points[a], points[b], points[c]) < 0 ? [a, c, b] : [a, b, c]
  const triangles: Triangle[] = [], edges = new Map<number, number[]>(), doubtful: [number, number][] = []
  const keyOf = (a: number, b: number) => Math.min(a, b) * 65536 + Math.max(a, b)
  const sides = ([a, b, c]: Triangle): [number, number][] => [[a, b], [b, c], [c, a]]
  // Puts a triangle in place of triangle `n`, keeping the list of who shares each edge.
  const set = (n: number, t: Triangle) => {
    if (triangles[n]) for (const [a, b] of sides(triangles[n])) {
      const at = edges.get(keyOf(a, b))!
      at.splice(at.indexOf(n), 1)
    }
    triangles[n] = t
    for (const [a, b] of sides(t)) {
      const key = keyOf(a, b), at = edges.get(key)
      if (at) at.push(n); else edges.set(key, [n])
      doubtful.push([a, b])
    }
  }
  const angle = (at: number, a: number, b: number) => {
    const ux = points[a][0] - points[at][0], uz = points[a][1] - points[at][1], vx = points[b][0] - points[at][0], vz = points[b][1] - points[at][1]
    return Math.atan2(Math.abs(ux * vz - uz * vx), ux * vx + uz * vz)
  }
  // Swaps the diagonal of any two triangles that would be less thin the other way.
  const settle = () => {
    for (let left = 2000; doubtful.length && left; left--) {
      const [a, b] = doubtful.pop()!, at = edges.get(keyOf(a, b))
      if (at?.length !== 2) continue
      const [m, n] = at
      const c = triangles[m].find(p => p !== a && p !== b)!, d = triangles[n].find(p => p !== a && p !== b)!
      if (angle(c, a, b) + angle(d, a, b) <= Math.PI + 1e-4 || turn(points[c], points[d], points[a]) * turn(points[c], points[d], points[b]) >= 0) continue
      set(m, facing(c, d, a)); set(n, facing(c, d, b))
    }
    doubtful.length = 0
  }
  for (const [a, b, c] of T.ShapeUtils.triangulateShape(outline.map(([x, z]) => new T.Vector2(x, z)), [])) set(triangles.length, facing(a, b, c))
  settle()

  const inside = (t: Triangle, p: Point) => sides(t).every(([a, b]) => turn(points[a], points[b], p) >= 0)
  const clear = ([x, z]: Point) => {
    let within = false
    for (let i = 0; i < outline.length; i++) {
      const a = outline[i], b = outline[(i + 1) % outline.length]
      if ((a[1] > z) !== (b[1] > z) && x < a[0] + (z - a[1]) / (b[1] - a[1]) * (b[0] - a[0])) within = !within
      if ((a[0] - x) ** 2 + (a[1] - z) ** 2 < (step * .65) ** 2) return false
    }
    return within
  }
  const box = new T.Box2().setFromPoints(outline.map(([x, z]) => new T.Vector2(x, z)))
  let last = 0
  for (let row = 0, z = box.min.y + step / 2; z < box.max.y; row++, z += step * .87) {
    for (let k = 0, x = box.min.x + (row % 2 ? step : step / 2); x < box.max.x; k++, x += step) {
      const p: Point = [x + (noise(k * 3.7 + .5, row * 5.3) - .5) * step * .4, z + (noise(k * 6.1, row * 2.9 + .5) - .5) * step * .4]
      if (!clear(p)) continue
      // The last triangle used or one near it usually holds the next point.
      let n = -1
      for (let back = 0; back < triangles.length && n < 0; back++) {
        const m = (last - back + triangles.length) % triangles.length
        if (inside(triangles[m], p)) n = m
      }
      if (n < 0) continue
      const [a, b, c] = triangles[n], at = points.push(p) - 1
      set(n, facing(a, b, at))
      set(triangles.length, facing(b, c, at))
      set(triangles.length, facing(c, a, at))
      last = triangles.length - 1
      settle()
    }
  }
  return { points, triangles }
}

// How far into the nearest of a scatter of points, one to each unit square: flat facets that meet in ridges.
function cells(x: number, y: number) {
  let near = 9, lift = 0
  for (let i = Math.floor(x) - 1; i <= Math.floor(x) + 1; i++) for (let k = Math.floor(y) - 1; k <= Math.floor(y) + 1; k++) {
    const d = Math.hypot(i + noise(i * 7.31 + .5, k * 3.17) - x, k + noise(i * 2.73, k * 9.11 + .5) - y)
    if (d < near) { near = d; lift = noise(i * 5.93 + .37, k * 4.41 + .71) }
  }
  return lift + near * .4 - .5
}

// A fragment snapped off the slab: flat fractured faces and sharp arrises, not a rounded pebble. `w` and `d`
// are half widths, `h` its height. It stands on y = 0.
export function shard(w: number, h: number, d: number, seed: number, material: T.Material) {
  const r = random(seed), points: T.Vector3[] = []
  for (const x of [-1, 1]) for (const y of [0, 1]) for (const z of [-1, 1])
    // One end pinches down, so it lies as a wedge or a sliver and not as a little block.
    points.push(new T.Vector3(x * w * (.45 + r() * .55), y * h * (.4 + r() * .6) * (x > 0 ? .45 : 1), z * d * (.45 + r() * .55) * (x > 0 ? .4 : 1)))
  for (let i = 0; i < 5; i++) points.push(new T.Vector3((r() - .5) * 2.1 * w, r() * h, (r() - .5) * 2.1 * d))
  const geo = new ConvexGeometry(points), p = geo.attributes.position, n = geo.attributes.normal, uv: number[] = []
  geo.computeBoundingBox()
  const low = geo.boundingBox!.min.y
  geo.translate(0, -low, 0)
  // The picture is laid on each face from the side it looks to most.
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i))
    const flat = ay > ax && ay > az
    uv.push((flat || az > ax ? p.getX(i) : p.getZ(i)) * 4 + seed * .31, (flat ? p.getZ(i) : p.getY(i)) * 4 + seed * .17)
  }
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  return new T.Mesh(geo, material)
}

// What the slab broke away from: crushed mortar, grit and black silt lying in the gaps and about the foot, fading
// raggedly into the paving within `reach`. It stands a few millimetres clear of y = 0, under any standing water.
// The pieces are those given to footprint(), with their matrices up to date.
export function brokenBed(pieces: T.Mesh[], seed: number, material: T.Material, reach = .11) {
  const cover = footprint(pieces), at = new T.Vector3(), foot = new Map<string, Point>()
  const box = new T.Box2()
  for (const piece of pieces) {
    const p = piece.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      at.fromBufferAttribute(p, i).applyMatrix4(piece.matrix)
      if (at.y > .008) continue
      foot.set(Math.round(at.x / .018) + ',' + Math.round(at.z / .018), [at.x, at.z])
      box.expandByPoint(new T.Vector2(at.x, at.z))
    }
  }
  box.expandByScalar(reach)
  const edge = [...foot.values()], step = lightGraphics ? .03 : .014
  const size = box.getSize(new T.Vector2())
  const across = Math.ceil(size.x / step), along = Math.ceil(size.y / step)
  const position: number[] = [], colour: number[] = [], uv: number[] = [], alpha: number[] = []
  const silt = new T.Color('#a2957c'), mortar = new T.Color('#fbf4e4'), brick = new T.Color('#d09a80'), c = new T.Color()
  for (let k = 0; k <= along; k++) for (let i = 0; i <= across; i++) {
    const x = box.min.x + i / across * size.x, z = box.min.y + k / along * size.y
    const under = cover.under(x, z) !== undefined
    const d = under ? 0 : Math.sqrt(edge.reduce((d, p) => Math.min(d, (p[0] - x) ** 2 + (p[1] - z) ** 2), 9))
    const far = reach * (.15 + smooth(fbm(x * 9 + seed, z * 9), .25, .75))
    // Ragged at every scale, so that it has no drawn outline.
    const a = 1 - smooth(d + (noise(x * 38, z * 38 + seed) - .5) * .05 + (noise(x * 90 + seed, z * 90) - .5) * .022, far * .45, far)
    alpha.push(a)
    const crumbs = noise(x * 75 + seed, z * 75)
    position.push(x, .0014 + a * (.0008 + .0022 * smooth(fbm(x * 23, z * 23 + seed), .3, .7) + .0011 * crumbs), z)
    c.copy(silt).lerp(mortar, smooth(fbm(x * 13 + 3, z * 13 + seed), .42, .68))
    if (noise(x * 31 + seed, z * 31) > .86) c.lerp(brick, .45)
    c.multiplyScalar(crumbs > .72 ? 1.45 : crumbs < .26 ? .5 : 1)
    // Wet dirt packed against the foot.
    c.multiplyScalar(.6 + .4 * smooth(d, 0, .022))
    colour.push(c.r, c.g, c.b, a * .94)
    uv.push(x * 4, z * 4)
  }
  const index: number[] = []
  for (let k = 0; k < along; k++) for (let i = 0; i < across; i++) {
    const a = k * (across + 1) + i, b = a + across + 1
    for (const t of [[a, b, a + 1], [a + 1, b, b + 1]]) if (t.some(n => alpha[n] > .01)) index.push(...t)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colour, 4))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return new T.Mesh(geo, material)
}

// The ground that the given pieces cover, seen from above, on a 6 mm grid: the height of the highest point over
// each square. Loose things are placed by it, so that none runs into a slab. Call it with the pieces' matrices
// up to date; positions are in their parent's frame.
export function footprint(pieces: T.Mesh[]) {
  const cell = .006, top = new Map<string, number>(), at = new T.Vector3()
  for (const piece of pieces) {
    piece.updateMatrix()
    const p = piece.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      at.fromBufferAttribute(p, i).applyMatrix4(piece.matrix)
      const key = Math.round(at.x / cell) + ',' + Math.round(at.z / cell)
      top.set(key, Math.max(at.y, top.get(key) ?? -1))
    }
  }
  return {
    // The highest point within `far` of a spot, or undefined where nothing covers it.
    under(x: number, z: number, far = cell) {
      let high: number | undefined
      const n = Math.ceil(far / cell), i = Math.round(x / cell), k = Math.round(z / cell)
      for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) {
        if (a * a + b * b > n * n + 1) continue
        const y = top.get((i + a) + ',' + (k + b))
        if (y !== undefined && !(high! >= y)) high = y
      }
      return high
    },
  }
}

// Concrete snapped through: mostly grey mortar and sand, with here and there a broken stone lying flush in it.
// Drawn again one width to each side, so the sheet repeats along its length.
function aggregate(c: CanvasRenderingContext2D, seed: number, wide: number, top: number, high: number, count: number, size: number) {
  const r = random(seed), tones = ['#8d877a', '#7d776b', '#615d54', '#858074', '#9a9485', '#7c6a59', '#55524a']
  c.save()
  c.beginPath(); c.rect(0, top, wide, high); c.clip()
  c.fillStyle = '#777267'; c.fillRect(0, top, wide, high)
  for (let i = 0; i < count; i++) {
    const x = r() * wide, y = top + r() * high, far = 6 + r() * 30, tone = i % 2 ? '52,48,40' : '160,154,140'
    for (const off of [-wide, 0, wide]) {
      const blot = c.createRadialGradient(x + off, y, 0, x + off, y, far)
      blot.addColorStop(0, `rgba(${tone},${.12 + (i % 5) * .05})`); blot.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = blot; c.fillRect(x + off - far, y - far, far * 2, far * 2)
    }
  }
  for (let i = 0; i < count; i++) {
    const far = size * (.15 + r() * r() * r() * .85), x = r() * wide, y = top + r() * high, turn = r() * 6, sides = 4 + Math.floor(r() * 4)
    const shape = Array.from({ length: sides }, (_, n) => { const a = turn + n / sides * Math.PI * 2, d = far * (.5 + r() * .6); return [Math.cos(a) * d, Math.sin(a) * d * .75] })
    const tone = tones[Math.floor(r() * tones.length)]
    for (const off of [-wide, 0, wide]) for (const [lift, fill] of [[1.8, 'rgba(34,30,24,.55)'], [-1, 'rgba(176,170,154,.5)'], [0, tone]] as const) {
      c.fillStyle = fill
      c.beginPath()
      for (const [dx, dy] of shape) c.lineTo(x + off + dx, y + dy + lift)
      c.fill()
    }
  }
  // Sand and pinholes over mortar and stones alike.
  for (let i = 0; i < wide * high / 22; i++) {
    c.fillStyle = i % 2 ? 'rgba(34,31,24,.5)' : 'rgba(184,177,160,.4)'
    c.fillRect(r() * wide, top + r() * high, 1 + r() * 2.2, 1 + r() * 2.2)
  }
  c.restore()
}

// The weathered top over the broken face.
function atlas() {
  return canvasMap(1024, 1024, c => {
    const r = random(417)
    c.fillStyle = '#7c776a'; c.fillRect(0, 0, 1024, 1024)
    const tones = ['26,24,19', '150,144,128', '84,66,44', '46,48,42']
    for (let i = 0; i < 260; i++) {
      const x = r() * 1024, y = r() * 768, far = 10 + r() * r() * 130, tone = tones[i % 4], blot = c.createRadialGradient(x, y, 0, x, y, far)
      blot.addColorStop(0, `rgba(${tone},${.14 + r() * .3})`); blot.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = blot; c.fillRect(x - far, y - far, far * 2, far * 2)
    }
    // Sand grain, then the stones that traffic has worn through the skin.
    for (let i = 0; i < 26000; i++) {
      c.fillStyle = i % 3 ? `rgba(22,20,15,${.12 + r() * .3})` : `rgba(164,158,142,${.08 + r() * .22})`
      c.fillRect(r() * 1024, r() * 768, .8 + r() * r() * 3, .8 + r() * r() * 3)
    }
    for (let i = 0; i < 700; i++) {
      c.fillStyle = ['rgba(150,143,127,.3)', 'rgba(66,62,54,.32)', 'rgba(116,92,72,.25)'][i % 3]
      c.beginPath(); c.ellipse(r() * 1024, r() * 768, 1.5 + r() * r() * r() * 11, 1.5 + r() * r() * r() * 8, r() * 3, 0, 7); c.fill()
    }
    // Air holes and knocked out stones, each with a pale lower lip.
    for (let i = 0; i < 150; i++) {
      const x = r() * 1024, y = r() * 768, far = 1 + r() * r() * r() * 6
      for (const [lift, fill] of [[1.6, 'rgba(190,184,168,.6)'], [0, 'rgba(14,12,9,.8)']] as const) {
        c.fillStyle = fill; c.beginPath(); c.ellipse(x, y + lift, far, far * .7, 0, 0, 7); c.fill()
      }
    }
    // Hairlines wandering off from nowhere in particular.
    c.strokeStyle = 'rgba(24,21,15,.45)'
    for (let i = 0; i < 9; i++) {
      let x = r() * 1024, y = r() * 700, turn = r() * 6.3
      c.lineWidth = .7 + r() * .8; c.beginPath(); c.moveTo(x, y)
      for (let s = 0; s < 16; s++) { turn += (r() - .5) * .9; x += Math.cos(turn) * 6; y = Math.min(750, y + Math.sin(turn) * 6); c.lineTo(x, y) }
      c.stroke()
    }
    aggregate(c, 418, 1024, 768, 256, 420, 34)
  })
}

// Water lies in patches on the top. The broken face is rough and stays matt.
function gloss() {
  const map = canvasMap(512, 512, c => {
    const r = random(419)
    c.fillStyle = '#e4e4e4'; c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 70; i++) {
      const x = r() * 512, y = r() * 360, far = 8 + r() * r() * 70, blot = c.createRadialGradient(x, y, 0, x, y, far)
      blot.addColorStop(0, 'rgba(92,92,92,.9)'); blot.addColorStop(.6, 'rgba(100,100,100,.65)'); blot.addColorStop(1, 'rgba(110,110,110,0)')
      c.fillStyle = blot; c.fillRect(x - far, y - far, far * 2, far * 2)
    }
    c.fillStyle = '#d6d6d6'; c.fillRect(0, 384, 512, 128)
  })
  map.colorSpace = T.NoColorSpace
  return map
}

// Keep the same patch of worn surface across a break. Smaller pieces can use
// different parts of the atlas without wrapping into the broken face below.
export function dampPlate(wide: number, long: number, high: number, seed: number, undercut = 0) {
  const geo = brokenPlate(wide, long, high, seed, undercut)
  const { position, uv } = geo.attributes
  const r = random(seed + 725)
  const dx = (r() - .5) * Math.max(0, SPAN - wide - .05)
  const dz = (r() - .5) * Math.max(0, SPAN - long - .05)
  for (let i = 0; i < uv.count; i++) {
    if (uv.getY(i) < .25) continue
    uv.setXY(i, .5 + (position.getX(i) + dx) / SPAN, .63 + (position.getZ(i) + dz) * .72 / SPAN)
  }
  return geo
}

// A film left on the trowelled surface. Use the same water boundary for darkening
// and reflection, leaving the exposed aggregate in the bottom strip dry.
export function dampPlateMaterial(base: T.MeshStandardMaterial) {
  const material = base.clone()
  const size = lightGraphics ? 192 : 512
  const mask = document.createElement('canvas')
  mask.width = mask.height = size
  const brush = mask.getContext('2d')!, water = brush.createImageData(size, size)
  const roughness = canvasMap(size, size, c => {
    const pixels = c.createImageData(size, size)
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const u = x / size, v = y / size, i = y * size + x
      const depth = fbm(u * 5, v * 4 + 35) + .17 * fbm(u * 39, v * 31) + .08 * noise(u * 151, v * 117)
      const wet = (1 - smooth(v, .71, .75)) * smooth(depth, .53, .68)
      water.data[i * 4 + 3] = Math.round(wet * 80)
      const value = Math.round(214 - 115 * wet)
      pixels.data.fill(value, i * 4, i * 4 + 3)
      pixels.data[i * 4 + 3] = 255
    }
    c.putImageData(pixels, 0, 0)
  })
  roughness.colorSpace = T.NoColorSpace
  const source = base.map!.image as HTMLCanvasElement
  const colour = canvasMap(source.width, source.height, c => {
    c.drawImage(source, 0, 0)
    brush.putImageData(water, 0, 0)
    c.drawImage(mask, 0, 0, source.width, source.height)
  })
  material.map = colour
  material.roughnessMap = roughness
  return material
}

let made: { slab: T.MeshStandardMaterial, chips: T.MeshStandardMaterial, bed: T.MeshStandardMaterial } | undefined
// `slab` is for brokenPlate, `chips` for the fragments broken off it, `bed` for brokenBed. `sky` is what the wet surfaces mirror.
export function brokenConcrete(sky: T.Texture) {
  if (made) return made
  const map = atlas(), stones = canvasMap(512, 512, c => aggregate(c, 420, 512, 0, 512, 420, 26))
  return made = {
    slab: new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2.2, roughness: 1, roughnessMap: gloss(), metalness: 0, vertexColors: true, envMap: sky, envMapIntensity: .24 }),
    chips: new T.MeshStandardMaterial({ map: stones, bumpMap: stones, bumpScale: 1.6, color: '#d6cfbe', roughness: .7, metalness: 0, flatShading: true, envMap: sky, envMapIntensity: .25 }),
    bed: new T.MeshStandardMaterial({ map: stones, bumpMap: stones, bumpScale: 2.5, color: '#d8d2c4', roughness: .62, metalness: 0, vertexColors: true, transparent: true, depthWrite: false, envMap: sky, envMapIntensity: .2 }),
  }
}
