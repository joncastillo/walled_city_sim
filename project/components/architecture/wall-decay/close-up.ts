import * as T from 'three'
import { random } from '../../../../engine/objects'
import { face, smooth, type Point, type Side } from './face'
import { bare, broken } from './finishes'
import { noise } from './noise'
import type { Patch } from './index'

// Wall failures seen from arm's length, for the few faces a walker can stand against. The plain spall and crack in
// index.ts stay for walls seen from the lane. Damage is invented.

type Vertex = { point: Point, shade: number }

// A hairline has no hard sides: a dark core that fades into the coat, with the pale arris of its far lip catching light.
const across = [[-1.5, 0], [-.45, 1], [.45, 1], [1.1, .4], [2.2, 0]] as const
let hairline: T.MeshStandardMaterial | undefined
const crackMaterial = () => hairline ??= new T.MeshStandardMaterial({
  vertexColors: true, transparent: true, depthWrite: false, roughness: 1, side: T.DoubleSide,
  polygonOffset: true, polygonOffsetFactor: -2,
})

// Breaks a straight run again and again, each time by less, so the line is jagged at every size.
function jagged(from: [number, number], to: [number, number], r: () => number): [number, number][] {
  const du = to[0] - from[0], dv = to[1] - from[1], long = Math.hypot(du, dv)
  if (long < .011) return [from, to]
  const shift = (r() - .5) * long * .34
  const mid: [number, number] = [(from[0] + to[0]) / 2 - dv / long * shift, (from[1] + to[1]) / 2 + du / long * shift]
  return [...jagged(from, mid, r), ...jagged(mid, to, r).slice(1)]
}

function strip(path: [number, number][], width: number, r: () => number, out: number, taperStart: boolean,
  points: number[], colours: number[]) {
  const rows = path.map(([u, v], i) => {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nu = -(b[1] - a[1]) / long, nv = (b[0] - a[0]) / long
    const k = i / (path.length - 1)
    // It pinches and opens along its length and dies out to nothing at its tip.
    const wide = width * (taperStart ? Math.min(1, .25 + k * 4) : 1) * Math.pow(1 - k, .6) * (.45 + r() * .85)
    return across.map(([s]) => [u + nu * wide * s, v + nv * wide * s, out] as Point)
  })
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < across.length - 1; j++) {
    for (const [row, col] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]]) {
      points.push(...rows[row][col])
      const tone = col < 3 ? [.012, .008, .005] : [.42, .37, .29]
      colours.push(...tone, across[col][1] * .92)
    }
  }
}

// A branching settlement crack. It opens widest at `from` and dies out toward `to`. `out` carries it clear of
// anything already lying on the face.
export function fineCrack(wall: T.Mesh, side: Side, from: [number, number], to: [number, number], seed: number,
  width = .004, out = .0022) {
  const r = random(seed), points: number[] = [], colours: number[] = []
  const path = jagged(from, to, r), du = to[0] - from[0], dv = to[1] - from[1], long = Math.hypot(du, dv)
  strip(path, width, r, out, true, points, colours)
  for (let i = 0; i < Math.round(long / .16); i++) {
    const at = Math.floor(path.length * (.15 + .6 * r())), turn = (r() < .5 ? -1 : 1) * (.5 + r() * .6)
    const reach = long * (.1 + .16 * r()), heading = Math.atan2(dv, du) + turn, [u, v] = path[at]
    strip(jagged([u, v], [u + Math.cos(heading) * reach, v + Math.sin(heading) * reach], r),
      width * .55 * (1 - at / path.length), r, out + .0001, false, points, colours)
  }
  const mesh = face(wall, side).add(points, crackMaterial())
  mesh.geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 4))
  return mesh
}

// A coat lifted and fallen away in layers: the finish stands proud at a broken edge, a step of the undercoat shows
// inside it, and the coarse bed lies behind. The outline is the contour of a noise field, so it breaks in bays,
// tongues and loose islands and never closes into an oval. Short cracks run on from it.
type Spot = [u: number, v: number, f: number]
// How far the coat's swell reaches past the break, and how far inside it the undercoat gives way.
const swell = .2, deeper = .27, cell = .008

// The part of a polygon on one side of a contour.
function cut(poly: Spot[], level: number, above: boolean) {
  const kept: Spot[] = []
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length]
    if ((a[2] >= level) === above) kept.push(a)
    if ((a[2] >= level) !== (b[2] >= level)) {
      const t = (level - a[2]) / (b[2] - a[2])
      kept.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, level])
    }
  })
  return kept
}

export function fallenCoat(wall: T.Mesh, side: Side, patch: Patch, rise = .012) {
  const f = face(wall, side), { u, v, w, h, seed, tint } = patch, r = random(seed)
  // Positive where the coat has gone.
  const gone = (a: number, b: number) => {
    const x = (a - u) / (w / 2), y = (b - v) / (h / 2), d = (Math.abs(x) ** 2.6 + Math.abs(y) ** 2.6) ** (1 / 2.6)
    return Math.min(1.35 - d, .8 - d + .8 * (noise(x * 2.1 + seed, y * 2.1) - .5)
      + .36 * (noise(a * 28, b * 28 + seed) - .5) + .14 * (noise(a * 95 + seed, b * 95) - .5))
  }
  const lip = (a: number, b: number) => rise * (.65 + .6 * noise(a * 22 + seed, b * 22))
  const under = (a: number, b: number) => .0056 + .0012 * noise(a * 80, b * 80 + seed)
  const bed = (a: number, b: number) => .0012 + .0022 * noise(a * 55, b * 55 + seed) + .0008 * noise(a * 170 + seed, b * 170)
  type Part = { points: number[], shades: number[] }
  const part = (): Part => ({ points: [], shades: [] })
  const coat = part(), edge = part(), second = part(), core = part()
  const put = (list: Part, point: Point, shade: number) => { list.points.push(...point); list.shades.push(shade) }
  const fill = (list: Part, poly: Spot[], out: (a: number, b: number, f: number) => number, shade: (a: number, b: number) => number) => {
    for (let i = 1; i < poly.length - 1; i++)
      for (const [a, b, far] of [poly[0], poly[i], poly[i + 1]]) put(list, [a, b, out(a, b, far)], shade(a, b))
  }
  // Light comes from above: what lies just under a higher coat is in its shadow.
  const shaded = (level: number) => (a: number, b: number) => (.84 + .32 * noise(a * 40, b * 40)) *
    (gone(a, b + .007) < level ? .5 : gone(a, b + .019) < level ? .76 : 1)
  // The broken thickness along one contour, facing into the fall: dark under its top, lit along its foot.
  const step = (triangle: Spot[], level: number, high: typeof lip, low: typeof lip) => {
    const ends = cut(triangle, level, true).filter(p => p[2] === level)
    if (ends.length !== 2) return
    let [p, q] = ends
    const du = q[0] - p[0], dv = q[1] - p[1], long = Math.hypot(du, dv)
    if (long < 1e-6) return
    const inside = triangle.reduce((a, b) => a[2] > b[2] ? a : b)
    const turned = dv * (inside[0] - p[0]) - du * (inside[1] - p[1]) < 0
    if (turned) [p, q] = [q, p]
    const shade = 1 - (turned ? -1 : 1) * .3 * du / long
    const top = (s: Spot): Point => [s[0], s[1], high(s[0], s[1])], foot = (s: Spot): Point => [s[0], s[1], low(s[0], s[1])]
    for (const point of [top(p), foot(p), foot(q), top(p), foot(q), top(q)]) put(edge, point, shade)
  }
  const nu = Math.ceil(w * 1.65 / cell), nv = Math.ceil(h * 1.65 / cell)
  const grid = Array.from({ length: nu + 1 }, (_, i) => Array.from({ length: nv + 1 }, (_, j): Spot => {
    const a = u + (i / nu - .5) * w * 1.65, b = v + (j / nv - .5) * h * 1.65
    return [a, b, gone(a, b)]
  }))
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = grid[i][j], b = grid[i + 1][j], c = grid[i + 1][j + 1], d = grid[i][j + 1]
    for (const triangle of [[a, b, c], [a, c, d]]) {
      fill(coat, cut(cut(triangle, -swell, true), 0, false),
        (x, y, far) => Math.max(.0006, lip(x, y) * T.MathUtils.smoothstep(far, -swell, 0)), () => 1)
      fill(second, cut(cut(triangle, 0, true), deeper, false), under, shaded(0))
      fill(core, cut(triangle, deeper, true), bed, shaded(deeper))
      step(triangle, 0, lip, under)
      step(triangle, deeper, under, bed)
    }
  }
  smooth(f.add(coat.points, wall.material as T.Material, undefined, coat.shades).geometry)
  f.add(edge.points, broken(tint), undefined, edge.shades)
  f.add(second.points, broken(tint), undefined, second.shades.map(s => s * .72))
  f.add(core.points, bare(tint), undefined, core.shades)
  // Cracks the fall has started, kept on the face.
  const { width, height, depth } = (wall.geometry as T.BoxGeometry).parameters
  const along = (side[1] === 'x' ? depth : width) / 2 - .012, up = height / 2 - .012
  for (let i = 0; i < 4; i++) {
    const turn = (i + .2 + r() * .6) / 4 * Math.PI * 2, x = Math.cos(turn) * w / 2, y = Math.sin(turn) * h / 2
    // The outermost point of the break on this bearing.
    let far = 1.4
    while (far > 0 && gone(u + x * far, v + y * far) < -swell * .7) far -= .02
    const start: [number, number] = [u + x * far, v + y * far], long = .05 + .11 * r()
    const heading = Math.atan2(y, x) + (r() - .5) * .9
    fineCrack(wall, side, start, [T.MathUtils.clamp(start[0] + Math.cos(heading) * long, -along, along),
      T.MathUtils.clamp(start[1] + Math.sin(heading) * long, -up, up)], seed + 11 + i, .0022, .0024)
  }
}
