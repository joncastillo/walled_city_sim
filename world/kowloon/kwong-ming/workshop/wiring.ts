import { cableEnds, trunkX, trunkY } from './end-runs'
import * as T from 'three'
import { box, rod, wire, type XYZ } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { couplingAt } from '../../../../components/plumbing/pipe'

export function hangPipe(pipe: T.Group, radius: number, ceiling: number) {
  const strap = aged('#6b5748')
  const top = ceiling - pipe.position.y
  for (let i = 0; couplingAt(i) < 20; i += 2) {
    const z = couplingAt(i)
    rod(pipe, [0, radius, z], [0, top, z], 0.011, strap, 8)
    box(pipe, [0, top - 0.012, z], [0.096, 0.025, 0.064], strap)
  }
}

const span = 20 / 8

export function feeds(g: T.Group, side: number, z: number) {
  const x = side * 1.29
  const bracket = 8 - span * Math.round((8 - z) / span)
  for (const delta of [-0.012, 0.012]) {
    wire(g, [[x - side * 0.014, 2.23, z], [side * 1.21, 2.36, z + delta],
      [side * 1.22, 2.56, z + delta], [side * 1.25, 2.642, bracket + delta]], 0.012)
  }
}

export function wiring(g: T.Group, r: () => number) {
  const steel = aged('#56594e')
  const jackets = ['#2e2c20', '#201e1a', '#3e3029', '#1b2625', '#716956']
  const supports = [-1.25, -0.28, 0.88, 1.25]
  cableEnds(g, supports)
  for (let j = 0; j <= 8; j++) {
    const z = 8 - j * span
    for (const x of supports) {
      box(g, [x, 2.615, z], [0.206, 0.027, 0.04], steel)
      rod(g, [x - 0.092, 2.6, z], [x - 0.092, 3.31, z], 0.01, steel, 8)
      rod(g, [x + 0.092, 2.6, z], [x + 0.092, 3.31, z], 0.01, steel, 8)
    }
  }
  for (let i = 0; i < 12; i++) {
    const z = 7.8 - i * 1.7
    box(g, [0, 3.14, z], [3.1, 0.2, 0.15], steel)
    const y = 2.696 - (i % 4) * .013
    for (let k = 0; k < 4; k++) {
      const start = z + k * 0.038
      const end = z + r() * 0.36
      const mid = y + k * 0.025
      wire(g, [[-trunkX, trunkY, start], [-0.81, mid + r() * 0.065, start + r() * 0.15],
        [0.5, mid - r() * .035, end - 0.12], [trunkX, trunkY, end]],
        0.009 + 0.009 * r(), jackets[(i + k) % jackets.length])
    }
  }
  for (let i = 0; i < 17; i++) {
    const x = supports[i % 4] + (Math.floor(i / 4) - 2) * 0.032
    const sag = .025 + r() * .025
    const points: XYZ[] = []
    for (let j = 0; j <= 16; j++) {
      const offset = j % 2 ? sag + r() * .012 : 0
      const drift = (r() - 0.5) * (j % 2 ? 0.069 : 0.005)
      points.push([x + drift, 2.642 - offset, 8 - j * span / 2])
    }
    points.unshift([x, 2.642, 8.44])
    points.push([x, 2.642, -12.44])
    wire(g, points, 0.01 + r() * 0.006, jackets[i % jackets.length])
  }
}
