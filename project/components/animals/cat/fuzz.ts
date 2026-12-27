import * as T from 'three'
import { random } from '../../../../engine/objects'

// Short hairs standing off the coat, so the outline reads as fur and not as a moulded surface. Each hair is one
// thin triangle that takes the colour, picture and light of the skin it grows from. Call after the normals are
// worked out. Only skin with a place in the coat picture grows hair: not eyes, nose leather or whiskers.
export function growFur(geometry: T.BufferGeometry, count = 7000, length = .012) {
  const names = ['position', 'normal', 'color', 'uv'] as const
  const source = names.map(name => Array.from(geometry.attributes[name].array))
  const index = Array.from(geometry.index!.array)
  const [position, normal, color, uv] = source
  const point = (i: number) => new T.Vector3().fromArray(position, i * 3)
  const areas: number[] = [], faces: number[] = []
  let total = 0
  for (let f = 0; f < index.length; f += 3) {
    const [a, b, c] = index.slice(f, f + 3)
    if (uv[a * 2] < .05) continue
    total += point(b).sub(point(a)).cross(point(c).sub(point(a))).length()
    areas.push(total)
    faces.push(f)
  }
  const r = random(907), comb = new T.Vector3(-.75, -.45, 0)
  let next = position.length / 3, face = 0
  for (let h = 0; h < count; h++) {
    const want = (h + r()) / count * total
    while (areas[face] < want) face++
    const corners = index.slice(faces[face], faces[face] + 3)
    let s = r(), t = r()
    if (s + t > 1) [s, t] = [1 - s, 1 - t]
    const weights = [1 - s - t, s, t]
    const mix = (data: number[], size: number) => Array.from({ length: size }, (_, k) =>
      corners.reduce((sum, corner, i) => sum + data[corner * size + k] * weights[i], 0))
    const at = new T.Vector3(...mix(position, 3) as [number, number, number])
    const out = new T.Vector3(...mix(normal, 3) as [number, number, number]).normalize()
    const along = comb.clone().addScaledVector(out, -comb.dot(out)).normalize()
    const across = new T.Vector3().crossVectors(out, along).multiplyScalar(.0006)
    const long = length * (.55 + r() * .7) * (at.y < .03 ? .4 : 1)
    const tip = at.clone().addScaledVector(out, long * .55).addScaledVector(along, long * .85)
    for (const p of [at.clone().add(across), at.clone().sub(across), tip]) {
      position.push(p.x, Math.max(p.y, at.y < 0 ? p.y : 0), p.z)
      normal.push(out.x, out.y, out.z)
      color.push(...mix(color, 3))
      uv.push(...mix(uv, 2))
    }
    index.push(next, next + 1, next + 2)
    next += 3
  }
  for (const [i, name] of names.entries())
    geometry.setAttribute(name, new T.Float32BufferAttribute(source[i], geometry.attributes[name].itemSize))
  geometry.setIndex(index)
}
