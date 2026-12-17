import { approach } from '../../tung-tau-tsuen/approach'
import { roadside } from '../../tung-tau-tsuen/shops'
import { gate } from '../../tung-tau-tsuen/approach/plan'
import { salon } from './salon'
import { salonMirror } from '../../studies/hairdresser/mirror'
import { fixturesAndLight } from './lighting'
import { checkSeams } from '../../../../engine/check-seams'
import { frontages } from './frontages'
import { junctions } from './crossings'
import { stair } from './stair'
import * as T from 'three'
import { batch, box, light, random, rod, wire } from '../../../../engine/objects'
import { pipe } from '../../../../components/plumbing/pipe'
import { enamel } from '../../../../components/signs/enamel'
import { worn } from '../../../../materials/surfaces'
import { aged } from '../../../../materials/oxidation'
import { northEdge, southEdge } from './map'
import { paving } from '../../../../materials/wet'
import { factory } from './factory'
import { fixtures } from './plan'

export function street(scene: T.Scene, low: boolean) {
  const shell = new T.Group()
  // Opaque subgrade keeps the sky out of subpixel cracks between adjacent slabs.
  box(shell, [0, -0.23, 0], [112, 0.18, 240], '#151410')
  const r = random(44),
    iron = '#353b35',
    rust = '#6a3f2b'
  const wall = worn('plaster', 45),
    tiles = worn('tile', 21),
    shutter = worn('shutter', 48)
  const floor = paving(scene, low, northEdge, southEdge)
  factory(shell, scene)
  stair(shell, scene)
  frontages(shell, wall, tiles, shutter)
  if (salon.enabled && !low) scene.add(salonMirror(salon.x, salon.z))
  if (salon.enabled) light(scene, [-2.87, 1.99, 2.16], '#ffa976', 3.9, 3.5)
  for (const side of [-1, 1]) {
    const runs = side === 1 ? [5, 2.34, -4.2, -7.42] : [4.09, 0.15, -5.23, -9.95]
    for (const z of runs) {
      box(shell, [side * 1.41, 1.63, z], [0.16, 3.26, 0.18], wall)
      rod(shell, [side * 1.31, 0.03, z], [side * 1.31, 3.28, z], 0.036, aged('#955632'))
      for (let j = 0; j < 4; j++)
        box(shell, [side * 1.31, 0.5 + j * 0.8, z], [0.1, 0.044, 0.13], aged(iron))
      if (z === -5.23 || z === 5 || z === -4.2) {
        box(shell, [side * 1.29, 1.75, z], [0.2, 0.4, 0.29], aged('#62675f'))
        for (const h of [1.59, 1.91])
          for (const dz of [-0.11, 0.11])
            rod(shell, [side * 1.19, h, z + dz], [side * 1.178, h, z + dz], 0.011, aged(rust))
        for (let n = 0; n < 5; n++)
          box(shell, [side * 1.185, 1.63 + n * 0.024, z], [0.014, 0.009, 0.156], iron)
        box(shell, [side * 1.18, 1.83, z], [0.025, 0.094, 0.14], '#a89d7d')
      }
    }
    for (let i = 0; i < (side === 1 ? 5 : 3); i++) {
      const p = pipe(20, 0.04 + 0.012 * (i % 3), [rust, iron, '#78776a'][i % 3])
      p.position.set(side * (1.27 - i * 0.227), 2.85 + 0.16 * (i % 2), -12)
      shell.add(p)
    }
  }
  for (const [a, b] of [
    [-4, -3.88],
    [-2.12, 0],
  ]) {
    box(shell, [1.6, 1.52, (a + b) / 2], [0.2, 3.04, b - a], tiles)
  }
  box(shell, [1.6, 2.79, -3], [0.2, 1.24, 1.76], wall)
  for (const z of [-3.94, -2.06]) box(shell, [1.415, 1.15, z], [0.17, 2.3, 0.12], rust)
  box(shell, [0, 3.4, (southEdge + northEdge) / 2], [3.3, 0.18, southEdge - northEdge], wall)
  for (let i = 0; i < 12; i++) {
    const z = 7.8 - i * 1.7
    box(shell, [0, 3.14, z], [3.1, 0.2, 0.15], iron)
    for (let k = 0; k < 4; k++)
      wire(
        shell,
        [
          [-1.5, 3, z],
          [-0.81, 2.57 + r() * 0.5, z + r()],
          [0.5, 2.44 + r() * 0.57, z - 0.5],
          [1.5, 3, z + r()],
        ],
        0.009 + 0.013 * r(),
      )
  }
  for (let i = 0; i < 17; i++) {
    const x = (r() - 0.5) * 2.6
    wire(
      shell,
      Array.from({ length: 17 }, (_, j) => [
        x + 0.14 * r(),
        j % 2 ? 2.35 + r() * 0.42 : 2.93,
        8 - j * 1.25,
      ]),
      0.008 + r() * 0.012,
    )
  }

  const signs: [number, number, string, string, string][] = [
    [-1, 1.24, '\u6c38\u5b89\u7406\u9aee', '#982719', '#ffdfa0'],
    [1, -2.04, '\u751f\u8a18\u9eb5\u5bb6', '#efc677', '#8e1a10'],
    [-1, -5.72, '\u8dcc\u6253\u91ab\u9928', '#c8dfcc', '#1f3735'],
    [1, -8.32, '\u7259\u79d1\u8a3a\u6240', '#84201e', '#f5dbb2'],
  ]
  for (const [s, z, text, bg, fg] of signs) {
    if (!salon.enabled && z === 1.24) continue
    const x = 1.086 * s
    const height = z === 1.24 ? 1.53 : z === -5.72 ? 0.97 : 1.24
    const width = z === -5.72 ? 0.34 : 0.452
    const y = 2.83 - height / 2
    box(shell, [x, y, z], [width + 0.03, height + 0.055, 0.122], iron)
    const board = enamel(text, width, height, bg, fg, 1.45)
    board.position.set(x, y, z + 0.064)
    shell.add(board)
    rod(shell, [x, 2.74, z], [1.5 * s, 2.74, z], 0.035, rust)
  }
  const header = enamel('\u751f\u8a18\u88fd\u9eb5\u5ee0', 1.96, 0.4, '#ffc36c', '#742318', 1.4)
  header.position.set(1.34, 2.39, -3)
  header.rotation.y = -Math.PI / 2
  shell.add(header)
  for (const [i, [a, b, c, d]] of fixtures.slice(3, 4).entries()) {
    for (let j = 0; j <= i + 1; j++) {
      const color = aged(['#4d6958', '#9e4028', '#675535'][(i + j) % 3])
      for (let k = 0; k < 4; k++)
        box(
          shell,
          [(a + b) / 2, 0.056 + j * 0.34 + k * 0.077, (c + d) / 2],
          [b - a, 0.052, d - c],
          color,
        )
      for (let k = 1; k < 8; k++)
        box(shell, [a + (k * (b - a)) / 8, 0.17 + j * 0.34, d], [0.012, 0.3, 0.02], color)
      for (const x of [a, b])
        for (const z of [c, d]) box(shell, [x, 0.17 + j * 0.34, z], [0.044, 0.34, 0.04], color)
    }
  }
  for (let i = 0; i < 240; i++) {
    const x = (r() > 0.5 ? 1 : -1) * (0.48 + r() * 0.85)
    const scrap = box(
      shell,
      [x, 0.012, r() * 19 - 11],
      [0.03 + r() * 0.106, 0.009, 0.02 + r() * 0.088],
      ['#908469', rust, iron, '#626451'][i % 4],
    )
    scrap.rotation.y = r() * 6
    scrap.rotation.z = r() * 0.27
  }
  fixturesAndLight(scene, shell, low)
  junctions(shell, scene, wall)
  approach(shell, scene)
  const road = new T.Group()
  roadside(road, scene)
  road.position.set(gate.x, 0, gate.z)
  for (const child of [...road.children]) if (child instanceof T.Light) scene.attach(child)
  shell.add(road)
  const conflicts = import.meta.env.DEV ? checkSeams(shell, floor) : 0
  batch(shell)
  if (!low) {
    floor.receiveShadow = true
    for (const mesh of shell.children) {
      mesh.castShadow = true
      mesh.receiveShadow = true
    }
  }
  scene.add(shell, new T.HemisphereLight(0xaccdd8, 0xaa8e6a, 0.44))
  scene.background = new T.Color('#152925')
  scene.fog = new T.FogExp2('#334d4d', 0.083)
  return conflicts
}
