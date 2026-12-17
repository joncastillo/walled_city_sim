import { wallFinish } from '../../../../materials/wall-finish'
import * as T from 'three'
import { box, rod, glow, random, light, paint, wire } from '../../../../engine/objects'
import { worn } from '../../../../materials/surfaces'
import { fixtures } from './plan'
import { factoryStock } from './factory-stock'

export function factory(group: T.Group, scene: T.Scene) {
  const tile = wallFinish('tile', 99, '#b9b9a5', .23),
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
  roller(group, metal)
  factoryStock(group, wood, metal)
  workbench(group, wood)
  box(group, [3.6, 2.24, -4.4], [1.48, 0.1, 0.23], metal)
  box(group, [3.6, 2.17, -4.4], [1.45, 0.04, 0.165], glow('#fff2c9', 3))
  light(scene, [3.49, 1.99, -3.96], '#ffcd88', 6, 4.7)
}

function roller(group: T.Group, metal: string) {
  const steel = '#9b9f91'
  const iron = '#353732'
  box(group, [3.26, 0.944, -4.89], [1.03, 0.065, 0.7], iron)
  for (const x of [2.84, 3.68]) {
    box(group, [x, 1.18, -4.89], [0.12, 0.48, 0.59], metal)
    for (const y of [1.19, 1.37]) {
      box(group, [x, y, -4.75], [0.15, 0.16, 0.17], iron)
      rod(group, [x - 0.09, y, -4.75], [x + 0.09, y, -4.75], 0.063, steel, 16)
      for (const z of [-4.81, -4.69]) {
        rod(group, [x - 0.086, y + 0.05, z], [x + 0.086, y + 0.05, z], 0.014, iron, 6)
      }
    }
  }
  rod(group, [2.9, 1.37, -4.75], [3.62, 1.37, -4.75], 0.084, steel, 20)
  rod(group, [2.9, 1.19, -4.75], [3.62, 1.19, -4.75], 0.084, '#696e66', 20)
  rod(group, [3.73, 1.37, -4.75], [3.91, 1.37, -4.75], 0.037, iron)
  const wheel = new T.Mesh(new T.TorusGeometry(0.146, 0.016, 8, 24), paint(iron))
  wheel.position.set(3.88, 1.37, -4.75)
  wheel.rotation.y = Math.PI / 2
  group.add(wheel)
  for (const angle of [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3]) {
    const y = 1.37 + Math.cos(angle) * 0.14
    const z = -4.75 + Math.sin(angle) * 0.14
    rod(group, [3.88, 1.37, -4.75], [3.88, y, z], 0.01, iron, 8)
  }
  rod(group, [3.88, 1.51, -4.75], [3.99, 1.51, -4.75], 0.019, '#74533a')
  const chute = box(group, [3.26, 1.06, -4.61], [0.76, 0.026, 0.23], steel)
  chute.rotation.x = 0.23
  const r = random(14)
  for (let i = 0; i < 37; i++) {
    const x = 2.975 + i * 0.015 + r() * 0.008
    wire(
      group,
      [
        [x, 1.28, -4.682],
        [x, 1.18, -4.645],
        [x + (r() - 0.5) * 0.026, 1.09, -4.57 - r() * 0.05],
      ],
      0.0027 + r() * 0.001,
      i % 3 === 0 ? '#c4a36b' : '#debf80',
    )
  }
}

function workbench(group: T.Group, wood: string) {
  box(group, [4.99, 0.929, -3.95], [0.55, 0.04, 0.62], wood)
  box(group, [4.99, 0.929, -1.96], [0.49, 0.037, 0.37], '#767567')
  const bowl = new T.Mesh(
    new T.LatheGeometry(
      [
        new T.Vector2(0, 0),
        new T.Vector2(0.075, 0),
        new T.Vector2(0.109, 0.043),
        new T.Vector2(0.12, 0.1),
        new T.Vector2(0.112, 0.1),
        new T.Vector2(0.1, 0.045),
        new T.Vector2(0.066, 0.012),
        new T.Vector2(0, 0.012),
      ],
      20,
    ),
    paint('#8f9384'),
  )
  bowl.position.set(5.1, 0.911, -2.71)
  group.add(bowl)
  const r = random(252)
  for (let i = 0; i < 32; i++) {
    const x = 4.89 + (r() - 0.5) * 0.27
    const z = -3.95 + (r() - 0.5) * 0.24
    const radius = 0.008 + r() ** 2 * 0.047
    const dust = new T.Mesh(new T.CircleGeometry(radius, 7), paint(i % 4 ? '#c5b695' : '#d1c6a8'))
    dust.rotation.x = -Math.PI / 2
    dust.scale.y = 0.32 + r() * 0.55
    dust.position.set(x, 0.9495 + i * 0.00002, z)
    group.add(dust)
  }
  for (let i = 0; i < 38; i++) {
    const x = 3.32 + i * 0.034 + r() * 0.045
    const z = -1.23 + (r() - 0.5) * 0.27
    const y = 0.926 + r() * 0.035
    wire(
      group,
      [
        [x, 0.913, z - r() * 0.16],
        [x + 0.035, y, z - 0.05],
        [x - 0.015, y + r() * 0.026, z + 0.02],
        [x + 0.06, 0.913, z + 0.065 + r() * 0.12],
      ],
      0.0029,
      i % 3 ? '#ddbd80' : '#bd995f',
    )
  }
}
