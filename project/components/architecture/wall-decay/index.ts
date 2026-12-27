import type * as T from 'three'
import { random } from '../../../../engine/objects'
import { face, type Point, type Side } from './face'
import { bare, broken, dark, mortar } from './finishes'

// Damage modelled on box walls. u, v: metres from the middle of the face. See face.ts.
export type Patch = { u: number, v: number, w: number, h: number, seed: number, tint?: string }

// square: a trowelled patch keeps straight sides; a fall of render does not.
function outline({ u, v, w, h, seed }: Patch, square = false) {
  const r = random(seed), n = 34
  let drift = 1
  return Array.from({ length: n }, (_, i) => {
    const a = i / n * Math.PI * 2
    drift = Math.max(.62, Math.min(1.2, drift + (r() - .5) * .28))
    const boxed = Math.pow(Math.abs(Math.cos(a)) ** 8 + Math.abs(Math.sin(a)) ** 8, -1 / 8)
    const far = square ? boxed * (.97 + .06 * r()) : drift * (.9 + .2 * r())
    return { du: Math.cos(a) * w / 2 * far, dv: Math.sin(a) * h / 2 * far, u, v, lift: r() }
  })
}

// A ring from flush with the wall up to a broken edge, the edge's thickness, and what it surrounds.
function blister(wall: T.Mesh, side: Side, patch: Patch, rise: number, floor: number,
  ring: T.Material, edge: T.Material, fill: T.Material, square = false) {
  const f = face(wall, side), loop = outline(patch, square), n = loop.length
  const rings: number[] = [], edges: number[] = [], edgeShade: number[] = [], inner: number[] = [], shade: number[] = []
  const put = (list: number[], ...points: Point[]) => points.forEach(p => list.push(...p))
  const at = (i: number, k: number, out: number): Point => {
    const p = loop[i % n]
    return [p.u + p.du * k, p.v + p.dv * k, out]
  }
  const lip = (i: number) => square ? rise : rise * (.35 + loop[i % n].lift ** 2)
  // The lifted coat throws a shadow onto what lies under its upper edge.
  const tone = (i: number) => 1 - .68 * Math.max(0, Math.sin(i / n * Math.PI * 2))
  const middle: Point = [patch.u, patch.v, floor]
  for (let i = 0; i < n; i++) {
    const wide = square ? 1.05 : 1.22
    put(rings, at(i, wide, .0006), at(i + 1, wide, .0006), at(i + 1, 1, lip(i + 1)))
    put(rings, at(i, wide, .0006), at(i + 1, 1, lip(i + 1)), at(i, 1, lip(i)))
    put(edges, at(i, 1, lip(i)), at(i + 1, 1, lip(i + 1)), at(i + 1, .97, floor))
    put(edges, at(i, 1, lip(i)), at(i + 1, .97, floor), at(i, .97, floor))
    edgeShade.push(1, 1, .7, 1, .7, .7)
    put(inner, at(i, .97, floor), at(i + 1, .97, floor), at(i + 1, .68, floor))
    put(inner, at(i, .97, floor), at(i + 1, .68, floor), at(i, .68, floor))
    shade.push(tone(i), tone(i + 1), 1, tone(i), 1, 1)
    put(inner, at(i, .68, floor), at(i + 1, .68, floor), middle)
    shade.push(1, 1, 1)
  }
  f.add(rings, ring)
  f.add(edges, edge, undefined, edgeShade)
  f.add(inner, fill, undefined, shade)
}

// A coat lifted and fallen away: the wall's own finish curls up round a patch of bare render.
export function spall(wall: T.Mesh, side: Side, patch: Patch, rise = .008) {
  // A wall in deep shade takes a plain dull ring: its own finish would miss the baked light and glow.
  blister(wall, side, patch, rise, .0014, patch.tint ? mortar(patch.tint) : wall.material as T.Material, broken(patch.tint), bare(patch.tint))
}

// A later repair: new mortar trowelled proud of the old coat.
export function repair(wall: T.Mesh, side: Side, patch: Patch) {
  blister(wall, side, patch, .005, .006, mortar(patch.tint), mortar(patch.tint), mortar(patch.tint), true)
}

// A settlement crack wandering from one point to another, widest in the middle.
export function crack(wall: T.Mesh, side: Side, from: [number, number], to: [number, number], seed: number, width = .006) {
  const f = face(wall, side), r = random(seed), points: number[] = []
  const du = to[0] - from[0], dv = to[1] - from[1], long = Math.hypot(du, dv), n = Math.ceil(long / .045)
  const across = [-dv / long, du / long]
  let drift = 0
  const path = Array.from({ length: n + 1 }, (_, i) => {
    drift = i === 0 || i === n ? 0 : drift * .7 + (r() - .5) * .045
    const k = i / n
    return { u: from[0] + du * k + across[0] * drift, v: from[1] + dv * k + across[1] * drift,
      half: width / 2 * Math.max(.12, Math.sin(Math.PI * k)) * (.6 + r() * .7) }
  })
  for (let i = 0; i < n; i++) {
    const a = path[i], b = path[i + 1]
    const corner = (p: typeof a, s: number) => [p.u + across[0] * p.half * s, p.v + across[1] * p.half * s, .0022]
    points.push(...corner(a, -1), ...corner(b, -1), ...corner(b, 1), ...corner(a, -1), ...corner(b, 1), ...corner(a, 1))
  }
  f.add(points, dark())
}
