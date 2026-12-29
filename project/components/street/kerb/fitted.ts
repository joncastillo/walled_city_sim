import * as T from 'three'
import { random } from '../../../../engine/objects'

// Cross sections run from the gutter (+Z) over the crown to the paving.
// Keep the bed level. Only the exposed lip loses stone to wheel strikes.
function stone(length: number, depth: number, r: () => number) {
  const geometry = new T.BufferGeometry()
  const xyz: number[] = [], uv: number[] = [], colour: number[] = [], indices: number[] = []
  const shift = r(), height = .0205 + r() * .001, tint = .86 + r() * .16
  const chip = .18 + r() * .64, loss = r() ** 2 * .009
  const steps = Math.ceil(length / .025)
  const front = depth / 2, back = -front, bed = .0003
  let previous = 0
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, end = i === 0 || i === steps
    const x = (t - .5) * length
    const bite = loss * Math.max(0, 1 - Math.abs(t - chip) * 13)
    const bevel = .004 + .002 * r() + bite + (end ? .003 : 0)
    const high = height - (end ? .002 : 0)
    const section = [
      [front, bed, .31], [front, high - bevel * .72, .64],
      [front - bevel * .3, high - bevel * .28, .91], [front - bevel, high, 1.04],
      [back + .003, high, .94], [back, high - .003, .72], [back, bed, .44],
    ]
    let distance = 0
    const start = xyz.length / 3
    for (const [j, [z, y, shade]] of section.entries()) {
      if (j) distance += Math.hypot(z - section[j - 1][0], y - section[j - 1][1])
      xyz.push(x, y, z)
      uv.push(shift + x / .64, distance / .16)
      const value = shade * tint * (end ? .68 : 1)
      colour.push(value, value, value)
      if (i && j) {
        const b = start + j, a = previous + j
        indices.push(a - 1, b - 1, b, a - 1, b, a)
      }
    }
    previous = start
    // Separate normals at the sawn ends. The underside faces the slab and is never seen.
    if (end) {
      const base = xyz.length / 3
      for (const [j, [z, y]] of section.entries()) {
        xyz.push(x, y, z)
        uv.push(shift + z / .64, y / .16)
        colour.push(.42, .4, .37)
        if (j >= 2) {
          const b = base + j
          if (i) indices.push(base, b, b - 1)
          else indices.push(base, b - 1, b)
        }
      }
    }
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export type Inlet = { x: number, width: number, recess: number }

// Divide each run anew between iron frames so no narrow cut ends are left beside them.
export function fittedStones(g: T.Group, west: number, east: number, z: number, road: number,
  finishes: T.Material[], inlets: readonly Inlet[]) {
  const r = random(Math.round(Math.abs(z) * 100))
  function course(left: number, right: number, recess = 0) {
    const count = Math.max(1, Math.round((right - left) / .64))
    const pitch = (right - left) / count
    for (let i = 0; i < count; i++) {
      const length = pitch - .006 - r() * .004
      const block = new T.Mesh(stone(length, .15 - recess, r), finishes[Math.floor(r() * finishes.length)])
      block.position.set(left + (i + .5) * pitch, 0, z - road * recess / 2)
      if (road < 0) block.rotation.y = Math.PI
      g.add(block)
    }
  }
  let start = west
  for (const { x, width, recess } of inlets) {
    course(start, x - width / 2)
    course(x - width / 2, x + width / 2, recess)
    start = x + width / 2
  }
  course(start, east)
}
