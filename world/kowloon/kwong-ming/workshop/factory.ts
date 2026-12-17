import * as T from 'three'
import { box, rod, glow, random, light } from '../../../../engine/objects'
import { worn } from '../../../../materials/surfaces'
import { fixtures } from './plan'

export function factory(group: T.Group, scene: T.Scene) {
  const tile = worn('tile', 99),
    wood = '#846043',
    metal = '#424843'
  box(group, [3.5, -0.05, -3], [4, 0.1, 4.65], worn('paving', 5))
  box(group, [5.58, 1.5, -3], [0.16, 3, 4.65], tile)
  for (const z of [-0.595, -5.405]) box(group, [3.52, 1.5, z], [4.05, 3, 0.16], tile)
  box(group, [3.6, 3, -3], [3.8, 0.12, 4.65], metal)
  for (const [a, b, c, d] of fixtures.slice(0, 3)) {
    box(group, [(a + b) / 2, 0.85, (c + d) / 2], [b - a, 0.09, d - c], wood)
    box(group, [(a + b) / 2, 0.902, (c + d) / 2], [b - a - 0.04, 0.016, d - c - 0.04], '#b09a73')
    for (const x of [a + 0.06, b - 0.06])
      for (const z of [c + 0.06, d - 0.06]) box(group, [x, 0.4, z], [0.086, 0.8, 0.086], metal)
  }
  // Roller, handwheel and hanging strands.
  for (const x of [2.84, 3.68]) {
    box(group, [x, 1.2, -4.89], [0.09, 0.65, 0.6], metal)
    rod(group, [x - 0.068, 1.37, -4.68], [x + 0.068, 1.37, -4.68], 0.074, '#93988e')
  }
  for (const z of [-5, -4.69]) rod(group, [2.9, 1.35, z], [3.65, 1.35, z], 0.148, '#bcc2b4', 24)
  const r = random(14)
  for (let i = 0; i < 56; i++) {
    const x = 2.94 + i * 0.012
    rod(group, [x, 1.39, -4.516], [x, 0.924 + r() * 0.08, -4.49], 0.005, '#e6c986', 5)
  }
  for (let i = 0; i < 7; i++) {
    const z = -4.78 + i * 0.54
    const sack = new T.Mesh(
      new T.SphereGeometry(1, 16, 12),
      new T.MeshLambertMaterial({ color: '#c4b99d' }),
    )
    sack.position.set(5, 0.43, z)
    sack.scale.set(0.32, 0.48, 0.25)
    group.add(sack)
    rod(group, [5, 0.71, z], [5, 0.84, z], 0.12, wood)
    rod(group, [5, 1, z], [5, 1.13 + r() * 0.32, z], 0.13, i % 2 ? '#9b4a2e' : metal)
    rod(group, [5, 0.92, z], [5, 1, z], 0.14, '#c6bd9e')
  }
  for (let i = 0; i < 3; i++) {
    box(group, [5.26, 1.65 + 0.39 * i, -3], [0.45, 0.05, 4], wood)
    for (let j = 0; j < 10; j++) {
      const z = -4.8 + j * 0.398
      rod(
        group,
        [5.21, 1.68 + 0.39 * i, z],
        [5.21, 1.88 + 0.39 * i + r() * 0.1, z],
        0.11,
        [metal, wood, '#ded0a3', '#784022'][j % 4],
      )
    }
  }
  for (let i = 0; i < 18; i++) {
    rod(group, [3 + i * 0.103, 1.49, -1.23], [3 + i * 0.103, 1.49, -0.83], 0.05, '#dbb67d')
  }
  box(group, [3.6, 2.24, -4.4], [1.48, 0.1, 0.23], metal)
  box(group, [3.6, 2.17, -4.4], [1.45, 0.04, 0.165], glow('#fff2c9', 3))
  light(scene, [3.49, 1.99, -3.96], '#ffcd88', 6, 4.7)
}
