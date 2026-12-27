import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// The shape of the coil, and the swept stick that the coil and its ash are both made from. Lengths in metres.
export const coilTurns = 3.6, coilEnd = coilTurns * Math.PI * 2, coilHeight = .037
export const coilReach = (a: number) => .006 + .0148 * a / (Math.PI * 2)

// A pressed stick: flat top and bottom, rounded edges, closed ends. `at`, `size` and `tint` take 0 to 1 along it.
export function sweep(steps: number, at: (t: number) => T.Vector3, size: (t: number) => [number, number], tint: (t: number, j: number) => T.Color) {
  const round = 14, position: number[] = [], uv: number[] = [], color: number[] = [], index: number[] = []
  const up = new T.Vector3(0, 1, 0), rings: T.Vector3[][] = []
  const soft = (v: number) => Math.sign(v) * Math.abs(v) ** .6
  const put = (p: T.Vector3, u: number, v: number, c: T.Color) => {
    position.push(p.x, p.y, p.z)
    uv.push(u, v)
    color.push(c.r, c.g, c.b)
    return position.length / 3 - 1
  }
  let run = 0, last = at(0)
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, centre = at(t)
    const along = at(Math.min(1, t + .002)).sub(at(Math.max(0, t - .002))).normalize()
    const side = up.clone().cross(along).normalize(), rise = along.clone().cross(side)
    const [wide, high] = size(t), ring: T.Vector3[] = []
    run += centre.distanceTo(last)
    last = centre
    for (let j = 0; j <= round; j++) {
      const a = j / round * Math.PI * 2
      const p = centre.clone().addScaledVector(side, soft(Math.cos(a)) * wide / 2).addScaledVector(rise, soft(Math.sin(a)) * high / 2)
      ring.push(p)
      put(p, run / .02, j / round, tint(t, j % round))
    }
    rings.push(ring)
  }
  const row = round + 1
  for (let i = 0; i < steps; i++) for (let j = 0; j < round; j++) {
    const a = i * row + j
    index.push(a, a + 1, a + row, a + 1, a + row + 1, a + row)
  }
  for (const i of [0, steps]) {
    const centre = rings[i].slice(0, round).reduce((sum, p) => sum.add(p), new T.Vector3()).divideScalar(round)
    const hub = put(centre, .5, .5, tint(i / steps, 0))
    const edge = rings[i].map((p, j) => put(p, .5 + Math.cos(j / round * 6.283) * .15, .5 + Math.sin(j / round * 6.283) * .3, tint(i / steps, j % round)))
    for (let j = 0; j < round; j++) index.push(hub, edge[i ? j : j + 1], edge[i ? j + 1 : j])
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

// Give a plain shape one vertex colour, so it can be merged with swept ones.
export function tinted(geometry: T.BufferGeometry, tone: T.Color | string) {
  const c = new T.Color(tone), count = geometry.attributes.position.count
  const data = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) data.set([c.r, c.g, c.b], i * 3)
  geometry.setAttribute('color', new T.BufferAttribute(data, 3))
  return geometry
}

// One mesh and one draw call for all the parts that share a finish.
export function joined(parts: T.BufferGeometry[], material: T.Material) {
  const flat = parts.map(part => part.index ? part.toNonIndexed() : part)
  return new T.Mesh(mergeGeometries(flat)!, material)
}
