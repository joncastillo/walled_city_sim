import * as T from 'three'
import { random } from '../../../engine/objects'
import { face, type Point, type Side } from './face'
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

// A coat lifted and fallen away: a ragged edge of uneven thickness, the old finish swelling up to it, and a lumpy
// bed of bare render behind, shaded under the overhanging side. Short cracks run on from the edge.
export function fallenCoat(wall: T.Mesh, side: Side, patch: Patch, rise = .012) {
  const f = face(wall, side), { u, v, w, h, seed, tint } = patch, r = random(seed), n = 160
  const loop = Array.from({ length: n }, (_, i) => {
    const a = i / n * Math.PI * 2, x = Math.cos(a), y = Math.sin(a)
    // Big lobes, then the bites of single flakes, then the grain of the break.
    const far = .56 + .6 * noise(x * 1.4 + seed, y * 1.4) + .15 * noise(x * 4.7, y * 4.7 + seed)
      + .09 * noise(x * 19 + seed, y * 19) + .035 * (r() - .5) - .02
    return { du: x * w / 2 * far, dv: y * h / 2 * far, y,
      lip: rise * (.4 + .75 * noise(x * 4 + seed + 7, y * 4)),
      swell: 1.05 + .15 * noise(x * 5, y * 5 + seed + 3) }
  })
  // The bed's height never reaches the lip, and never touches the wall.
  const bed = (x: number, y: number) => .0012 + .0022 * noise(x * 55, y * 55 + seed) + .0012 * noise(x * 170 + seed, y * 170)
  const vertex = (i: number, k: number, shade: number, out?: number): Vertex => {
    const p = loop[i % n], x = u + p.du * k, y = v + p.dv * k
    return { point: [x, y, out ?? bed(x, y)], shade }
  }
  type Part = { points: number[], shades: number[] }
  const part = (): Part => ({ points: [], shades: [] })
  const coat = part(), edge = part(), inner = part()
  const quad = (list: Part, a: Vertex, b: Vertex, c: Vertex, d: Vertex) => {
    for (const one of [a, b, c, a, c, d]) { list.points.push(...one.point); list.shades.push(one.shade) }
  }
  // Light comes from above: the upper edge shades the bed under it, the lower edge is lit.
  const under = (i: number, k: number) => {
    const p = loop[i % n], grain = .82 + .36 * noise((u + p.du * k) * 38, (v + p.dv * k) * 38)
    return grain * (1 - .66 * Math.max(0, p.y) * T.MathUtils.smoothstep(k, .55, .96))
  }
  const bedRings = [.93, .84, .7, .54, .36, .18, 0]
  for (let i = 0; i < n; i++) {
    const a = loop[i], b = loop[(i + 1) % n], j = i + 1
    const half = (p: typeof a) => (1 + p.swell) / 2
    quad(coat, vertex(i, a.swell, 1, .0005), vertex(j, b.swell, 1, .0005),
      vertex(j, half(b), 1, b.lip * .5), vertex(i, half(a), 1, a.lip * .5))
    quad(coat, vertex(i, half(a), 1, a.lip * .5), vertex(j, half(b), 1, b.lip * .5),
      vertex(j, 1, 1, b.lip), vertex(i, 1, 1, a.lip))
    // The broken thickness, in two steps, so it does not read as one cut face.
    const lit = (p: typeof a) => 1.05 - .6 * p.y
    const ledge = (p: typeof a) => Math.max(.0046, p.lip * .55)
    quad(edge, vertex(i, 1, 1.15, a.lip), vertex(j, 1, 1.15, b.lip),
      vertex(j, .975, lit(b), ledge(b)), vertex(i, .975, lit(a), ledge(a)))
    quad(edge, vertex(i, .975, lit(a), ledge(a)), vertex(j, .975, lit(b), ledge(b)),
      vertex(j, .93, lit(b) * .72), vertex(i, .93, lit(a) * .72))
    for (let k = 0; k < bedRings.length - 1; k++) {
      const outer = bedRings[k], next = bedRings[k + 1]
      quad(inner, vertex(i, outer, under(i, outer)), vertex(j, outer, under(j, outer)),
        vertex(j, next, under(j, next)), vertex(i, next, under(i, next)))
    }
  }
  f.add(coat.points, wall.material as T.Material, undefined, coat.shades)
  f.add(edge.points, broken(tint), undefined, edge.shades)
  f.add(inner.points, bare(tint), undefined, inner.shades)
  // Cracks the fall has started, kept on the face.
  const { width, height, depth } = (wall.geometry as T.BoxGeometry).parameters
  const along = (side[1] === 'x' ? depth : width) / 2 - .012, up = height / 2 - .012
  for (let i = 0; i < 4; i++) {
    const at = Math.floor((i + r() * .6) / 4 * n) % n, p = loop[at], long = .05 + .11 * r()
    const start: [number, number] = [u + p.du * p.swell, v + p.dv * p.swell]
    const heading = Math.atan2(p.dv, p.du) + (r() - .5) * .9
    fineCrack(wall, side, start, [T.MathUtils.clamp(start[0] + Math.cos(heading) * long, -along, along),
      T.MathUtils.clamp(start[1] + Math.sin(heading) * long, -up, up)], seed + 11 + i, .0022, .0024)
  }
}
