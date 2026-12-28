// Surface damage for a pier's two flanks (pier-wear.ts): peeled paint and cracks, 90 mm out from its middle.
import * as T from 'three'
import { random } from '../../../../../engine/objects'

// Smooth noise along a length, 0 to 1: broken edges and dirt are uneven at the size of their stones, not rippled.
export function noise(seed: number) {
  const r = random(seed), lumps = Array.from({ length: 97 }, r)
  return (v: number) => {
    const i = Math.floor(v), at = ((i % 97) + 97) % 97
    return T.MathUtils.lerp(lumps[at], lumps[(at + 1) % 97], v - i)
  }
}

// A flat piece of a flank, z out from the pier's middle along side: triangles given as [x, y, out] corners, turned
// to face outward and toned for the vertex-coloured finishes.
function onFlank(triangles: [number, number, number][][], side: number, tone: number) {
  const position: number[] = [], uv: number[] = [], color: number[] = []
  for (const corners of triangles) {
    const [a, b, c] = corners
    const turn = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    for (const [x, y, out] of turn * side > 0 ? [a, b, c] : [a, c, b]) {
      position.push(x, y, side * out)
      uv.push(x, y)
      color.push(tone, tone, tone * .96)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  g.computeVertexNormals()
  return g
}

// A place where the top coat has come away: an older, duller one bare in a ragged outline, and along its head
// the loose edge of the paint standing off the face.
export function peel(seed: number, side: number, x: number, y: number, wide: number, tall: number) {
  const r = random(seed), big = noise(seed + 1), small = noise(seed + 2), count = 36, face = .0907
  const rim = Array.from({ length: count }, (_, i) => {
    const turn = i / count * Math.PI * 2, far = .3 + .5 * big(i / 5) + .2 * small(i / 1.6)
    return [x + Math.cos(turn) * wide * far, y + Math.sin(turn) * tall * far, face] as [number, number, number]
  })
  const next = (i: number) => (i + 1) % count
  const bared = onFlank(rim.map((p, i) => [[x, y, face], p, rim[next(i)]]), side, .8 + r() * .1)
  const lip = rim.map(([px, py], i): [number, number, number] => {
    const up = Math.max(0, Math.sin(i / count * Math.PI * 2)), open = up * small(i / 2 + 9)
    return [px, py - .007 * open, face + .0003 + .0036 * open]
  })
  const curl = rim.slice(0, count / 2).flatMap((p, i): [number, number, number][][] => {
    const a: [number, number, number] = [p[0], p[1], face + .0003]
    const b: [number, number, number] = [rim[next(i)][0], rim[next(i)][1], face + .0003]
    return [[a, b, lip[next(i)]], [a, lip[next(i)], lip[i]]]
  })
  return [bared, onFlank(curl, side, 1.06)] as const
}

// A crack that follows a rusting bar away from a hollow, closing as it goes.
export function split(seed: number, side: number, x: number, from: number, to: number) {
  const r = random(seed), count = Math.max(3, Math.ceil(Math.abs(to - from) / .018)), face = .0904
  let at = x
  const line = Array.from({ length: count + 1 }, (_, i) => {
    if (i) at = T.MathUtils.clamp(at + (r() - .5) * .011, -.052, .052)
    const half = .0009 * (1 - i / count) + .0002, y = T.MathUtils.lerp(from, to, i / count)
    return [[at - half, y, face], [at + half, y, face]] as [number, number, number][]
  })
  return onFlank(line.slice(1).flatMap(([c, d], i) => {
    const [a, b] = line[i]
    return [[a, b, d], [a, d, c]]
  }), side, 1)
}
