import * as T from 'three'

// Turns a shape given as a distance field into one closed mesh, for lumpy solids that boxes cannot make.
// 'oval', 'taper' and 'blend' make and join simple fields.
export type Field = (x: number, y: number, z: number) => number

// One closed skin round the negative part of a distance field (surface nets). Metres. The box must hold the whole shape.
export function skin(field: Field, min: number[], max: number[], cell: number) {
  const n = min.map((v, i) => Math.ceil((max[i] - v) / cell) + 1)
  const id = (i: number, j: number, k: number) => i + n[0] * (j + n[1] * k)
  const value = new Float32Array(n[0] * n[1] * n[2])
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++)
    value[id(i, j, k)] = field(min[0] + i * cell, min[1] + j * cell, min[2] + k * cell)
  const vertex = new Int32Array(value.length).fill(-1), position: number[] = [], normal: number[] = [], index: number[] = []
  // A vertex in each cell the surface crosses, at the mean of the crossings on its twelve edges.
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let x = 0, y = 0, z = 0, count = 0
    for (let c = 0; c < 8; c++) for (const bit of [1, 2, 4]) {
      if (c & bit) continue
      const d = c | bit
      const a = value[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))], b = value[id(i + (d & 1), j + (d >> 1 & 1), k + (d >> 2))]
      if (a < 0 === b < 0) continue
      const t = a / (a - b)
      x += (c & 1) + (bit === 1 ? t : 0); y += (c >> 1 & 1) + (bit === 2 ? t : 0); z += (c >> 2) + (bit === 4 ? t : 0)
      count++
    }
    if (!count) continue
    const p = [min[0] + (i + x / count) * cell, min[1] + (j + y / count) * cell, min[2] + (k + z / count) * cell]
    vertex[id(i, j, k)] = position.length / 3
    position.push(...p)
    const e = cell * .5
    const g = new T.Vector3(field(p[0] + e, p[1], p[2]) - field(p[0] - e, p[1], p[2]),
      field(p[0], p[1] + e, p[2]) - field(p[0], p[1] - e, p[2]), field(p[0], p[1], p[2] + e) - field(p[0], p[1], p[2] - e)).normalize()
    normal.push(g.x, g.y, g.z)
  }
  // A quad across every grid edge that changes sign, joining the four cells round it.
  const step = [1, n[0], n[0] * n[1]]
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const at = id(i, j, k)
    for (let axis = 0; axis < 3; axis++) {
      const inside = value[at] < 0
      if (inside === value[at + step[axis]] < 0) continue
      const u = step[(axis + 1) % 3], v = step[(axis + 2) % 3]
      const q = [vertex[at - u - v], vertex[at - v], vertex[at], vertex[at - u]]
      if (!inside) q.reverse()
      index.push(q[0], q[1], q[2], q[0], q[2], q[3])
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  geometry.setIndex(index)
  return geometry
}

// Fields to combine. Ellipsoid distance is approximate but close enough to mesh.
export const oval = (x: number, y: number, z: number, rx: number, ry: number, rz: number) => {
  const k = Math.hypot(x / rx, y / ry, z / rz), g = Math.hypot(x / rx / rx, y / ry / ry, z / rz / rz)
  return g ? k * (k - 1) / g : -Math.min(rx, ry, rz)
}
// A rounded rod from a to b whose radius runs from ra to rb.
export function taper(x: number, y: number, z: number, a: number[], b: number[], ra: number, rb: number) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2]
  const t = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)))
  return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (ra + (rb - ra) * t)
}
export const blend = (a: number, b: number, k: number) => {
  const h = Math.max(0, k - Math.abs(a - b)) / k
  return Math.min(a, b) - h * h * k / 4
}
