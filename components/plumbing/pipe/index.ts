import * as T from 'three'
import { box, rod } from '../../../engine/objects'
import { aged } from '../../../materials/oxidation'

export const couplingAt = (index: number) => 0.24 + index * 1.65

export function pipe(length = 4, radius = 0.055, color = '#58635b') {
  const p = new T.Group()
  const shaft = (a: number, b: number, r: number, c: string) => {
    const part = rod(p, [0, 0, a], [0, 0, b], r, aged(c), 16)
    const uv = part.geometry.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * Math.max(1, Math.round(b - a)))
  }
  shaft(0, length, radius, color)
  const lug = aged('#594f40')
  const bolt = aged('#ad976e')
  for (let i = 0; couplingAt(i) < length - 0.08; i++) {
    const z = couplingAt(i)
    const edge = radius * 1.28
    shaft(z - 0.071, z + 0.071, radius * 1.13, '#47372b')
    shaft(z - 0.046, z + 0.046, edge, color)
    for (const side of [-1, 1]) {
      const lip = z + side * 0.061
      shaft(lip - 0.006, lip + 0.006, radius * 1.2, '#6e5540')
      const x = side * (edge + 0.012)
      box(p, [x, 0, z], [0.032, 0.017, 0.04], lug)
      rod(p, [x, -0.018, z], [x, 0.013, z], 0.01, bolt, 6)
    }
  }
  return p
}
