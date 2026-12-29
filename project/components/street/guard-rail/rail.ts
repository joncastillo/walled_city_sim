import * as T from 'three'

// Cross sections in millimetres (height, depth). The cap rolls over the
// shoulders of the green handrail. Its exact profile is provisional.
type Point = [number, number]
const hand: Point[] = [
  [30, 0], [29, 24], [28, 29], [26, 32], [23, 32], [21, 30], [21, 24],
  [19, 22], [-17, 22], [-20, 21], [-22, 18],
]
const bar: Point[] = [[22, 18], [21, 21], [18, 22], [-18, 22], [-21, 21], [-22, 18]]

function section(city: boolean, upper: boolean): Point[] {
  if (!city) return Array.from({ length: 16 }, (_, i) => {
    const a = i * Math.PI / 8
    return [17 * Math.cos(a), 17 * Math.sin(a)]
  })
  const side = upper ? hand : bar
  return [...side, ...side.slice(upper ? 1 : 0).reverse().map(([y, z]): Point => [y, -z])]
}

// Open ends seat against the joint faces. Sweep whole rings so the lip,
// underside and highlight follow the same bend, even on a damaged rail.
export function rail(length: number, city: boolean, upper: boolean, bow: number, sag: number, shift: number) {
  const profile = section(city, upper), count = profile.length
  const xyz: number[] = [], uv: number[] = [], indices: number[] = []
  const steps = 20
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, bend = Math.sin(Math.PI * t) ** 2
    let distance = 0
    for (let j = 0; j <= count; j++) {
      const [y, z] = profile[j % count]
      if (j) {
        const [py, pz] = profile[j - 1]
        distance += Math.hypot(y - py, z - pz)
      }
      xyz.push((t - .5) * length, y / 1000 + sag * bend, z / 1000 + bow * bend)
      uv.push(shift + t * length / 1.2, shift * 3.7 - distance / 600)
      if (i && j) {
        const d = i * (count + 1) + j, a = d - count - 2
        indices.push(a, a + 1, d, a, d, d - 1)
      }
    }
  }
  const mesh = new T.BufferGeometry()
  mesh.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  mesh.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  mesh.setIndex(indices)
  mesh.computeVertexNormals()
  const normals = mesh.attributes.normal
  for (let i = 0; i <= steps; i++) {
    const a = i * (count + 1), b = a + count
    const n = new T.Vector3().fromBufferAttribute(normals, a).add(new T.Vector3().fromBufferAttribute(normals, b)).normalize()
    normals.setXYZ(a, n.x, n.y, n.z)
    normals.setXYZ(b, n.x, n.y, n.z)
  }
  return mesh
}
