import * as T from 'three'
import { pipeFinish } from './finish'
import { box, rod } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'

export const couplingAt = (index: number) => 0.24 + index * 1.65

export function pipe(length = 4, radius = 0.055, color = '#58635b') {
  const p = new T.Group()
  const shaft = (a: number, b: number, r: number, c: string) => {
    const part = rod(p, [0, 0, a], [0, 0, b], r, aged(c), 16)
    const uv = part.geometry.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * Math.max(1, Math.round(b - a)))
  }
  const joints = []
  for (let i = 0; couplingAt(i) < length - .08; i++) joints.push(couplingAt(i))
  const run = rod(p, [0,0,0], [0,0,length], radius, pipeFinish(color,length,joints), 16)
  const uv = run.geometry.getAttribute('uv')
  const offset = (radius * 347 + length * .13) % 1
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) + offset)
  const lug = aged('#594f40')
  const bolt = aged('#ad976e')
  for (const z of joints) {
    const edge = radius * 1.28
    shaft(z - 0.071, z + 0.071, radius * 1.13, '#47372b')
    shaft(z - 0.046, z + 0.046, edge, color)
    const angle = Math.sin(z * 16 + offset * 31) * .48
    for (const side of [-1, 1]) {
      const lip = z + side * 0.061
      shaft(lip - 0.006, lip + 0.006, radius * 1.2, '#6e5540')
      const x = side * (edge + 0.012)
      const bracket = box(p, [x, 0, z], [0.032, 0.017, 0.04], lug)
      const pin = rod(p, [x, -0.018, z], [x, 0.013, z], 0.01, bolt, 6)
      for (const part of [bracket, pin]) {
        part.position.applyAxisAngle(new T.Vector3(0,0,1), angle)
        part.rotateZ(angle)
      }
    }
  }
  return p
}
