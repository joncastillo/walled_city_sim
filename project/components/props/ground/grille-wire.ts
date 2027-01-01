import * as T from 'three'
import { noise } from './index'

// One continuous skin per wire. Both directions use the same crossing points.
// The heavier lengthwise wires sit on the angles and carry the cross wires.
export function grilleWire(wide: number, long: number, seed: number, height: (x: number, z: number) => number,
  iron: T.MeshStandardMaterial) {
  const bays = Math.max(1, Math.round(long / .9))
  const rows = bays * Math.max(2, Math.round(long / bays / .12))
  const columns = Math.max(2, Math.round(wide / .12))
  const pitch = long / rows
  const grid = Array.from({ length: rows + 1 }, (_, j) => {
    const z = j * pitch - long / 2
    return Array.from({ length: columns + 1 }, (_, i) => {
      const x = i * wide / columns - wide / 2
      const fixed = j % (rows / bays) === 0 || i === 0 || i === columns
      const px = fixed ? x : x + (noise(x * 4 + seed, z * 4) - .5) * .024
      const pz = fixed ? z : z + (noise(x * 4, z * 4 + seed) - .5) * .024
      return new T.Vector3(px, height(px, pz), pz)
    })
  })

  const positions: number[] = [], colors: number[] = [], uv: number[] = [], indices: number[] = []
  const sides = 8
  function strand(points: T.Vector3[], across: boolean, radius: number, offset: number) {
    let distance = 0
    for (const [i, p] of points.entries()) {
      if (i) distance += p.distanceTo(points[i - 1])
      const start = positions.length / 3
      // Vary the oxidation along the run and leave brighter zinc on the crown.
      const rust = noise(p.x * 5 + seed, p.z * 5)
      for (let k = 0; k <= sides; k++) {
        const angle = k / sides * Math.PI * 2
        const side = radius * Math.sin(angle), rise = radius * Math.cos(angle)
        positions.push(p.x + (across ? 0 : side), p.y + (across ? .0036 : -radius - .0007) + rise,
          p.z - (across ? side : 0))
        uv.push(offset + distance / .25, offset + angle * radius / .25)
        const tone = .8 + .46 * rust + .12 * Math.cos(angle)
        colors.push(tone, tone * (.82 + .18 * rust), tone * (.7 + .3 * rust))
        if (i && k) {
          const a = start + k - 1, b = a - sides - 1
          indices.push(b, a, a + 1, b, a + 1, b + 1)
        }
      }
    }
    const last = positions.length / 3 - sides - 1
    const first = last - (points.length - 1) * (sides + 1)
    for (let k = 1; k < sides - 1; k++) {
      indices.push(first, first + k, first + k + 1, last, last + k + 1, last + k)
    }
  }
  grid.forEach((row, j) => strand(row, true, .0034, j * .37))
  for (let i = 0; i <= columns; i++) {
    const run: T.Vector3[] = []
    grid.forEach((row, j) => {
      const p = row[i]
      if (j % (rows / bays) !== 0) run.push(p)
      else {
        // Keep the rod level over the full width of the beam.
        if (j > 0) run.push(new T.Vector3(p.x, p.y, p.z - .026))
        run.push(p)
        if (j < rows) run.push(new T.Vector3(p.x, p.y, p.z + .026))
      }
    })
    strand(run, false, i % 3 === 0 || i === columns ? .0065 : .0034, i * .61)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const metal = iron.clone()
  metal.vertexColors = true

  // Hang scraps between rods, following the actual straight edge between two bends.
  function segment(x: number, z: number) {
    const j = T.MathUtils.clamp(Math.round((z + long / 2) / pitch), 1, rows - 1)
    const row = grid[j % (rows / bays) === 0 ? j + (z < grid[j][0].z ? -1 : 1) : j]
    const i = T.MathUtils.clamp(Math.floor((x / wide + .5) * columns), 0, columns - 1)
    return [row[i], row[i + 1]] as const
  }
  function tie(x: number, z: number) {
    const [a, b] = segment(x, z)
    const t = T.MathUtils.clamp((x - a.x) / (b.x - a.x), .2, .8)
    const point = a.clone().lerp(b, t)
    point.y += .0002
    return point
  }
  return { mesh: new T.Mesh(geometry, metal), tie, segment }
}
