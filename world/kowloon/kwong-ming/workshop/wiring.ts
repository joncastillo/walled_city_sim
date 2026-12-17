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
    const line: XYZ[] = [[x - side * 0.014, 2.23, z], [side * 1.21, 2.36, z + delta],
      [side * 1.22, 2.56, z + delta], [side * 1.25, 2.642, bracket + delta]]
    if(side>0) line.push([-1.25,2.642,bracket+delta])
    wire(g,line,.012)
  }
}

export function wiring(g: T.Group, r: () => number) {
  const steel = aged('#56594e')
  const jackets = ['#2e2c20', '#201e1a', '#3e3029', '#1b2625', '#716956']
  const supports = [-1.25, -.79, -1.02, -.56]
  cableEnds(g, supports)
  for (let j = 0; j <= 8; j++) {
    const z = 8 - j * span
    for (const x of supports) {
      box(g, [x, 2.615, z], [0.206, 0.027, 0.04], steel)
      rod(g, [x - 0.092, 2.6, z], [x - 0.092, 3.31, z], 0.01, steel, 8)
      rod(g, [x + 0.092, 2.6, z], [x + 0.092, 3.31, z], 0.01, steel, 8)
    }
  }
  // Only the noodle sign and fixture branches cross to the opposite wall.
  wire(g,[[-trunkX,trunkY,-1.95],[.28,2.64,-1.96],[trunkX,2.395,-1.95]],.014)
  for(const z of [5.02,-6.96])
    wire(g,[[-1.25,2.642,z],[.03,2.61,z],[z>0?.34:.38,2.61,z]],.012)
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
