import { salonKey } from '../../studies/hairdresser/indirect'
import { riser } from '../../../../components/plumbing/pipe/riser'
import { laneHeight } from './grade'
import { pavingSteps } from './paving-steps'
import { overhangs } from './overhangs'
import { roomServices } from './services'
import { pipeReturns } from './end-runs'
import { feeds, hangPipe, wiring } from './wiring'
import { painted } from './painted'
import { hangingBoards } from './hanging-boards'
import { neon } from './neon'
import { electrical } from './electrical'
import { approach } from '../../tung-tau-tsuen/approach'
import { roadside } from '../../tung-tau-tsuen/shops'
import { gate } from '../../tung-tau-tsuen/approach/plan'
import { salon } from './salon'
import { salonMirror } from '../../studies/hairdresser/mirror'
import { fixturesAndLight, neonEnabled } from './lighting'
import { checkSeams } from '../../../../engine/check-seams'
import { frontages } from './frontages'
import { junctions } from './crossings'
import { stair } from './stair'
import * as T from 'three'
import { batch, box, light, random, rod } from '../../../../engine/objects'
import { pipe } from '../../../../components/plumbing/pipe'
import { enamel } from '../../../../components/signs/enamel'
import { worn } from '../../../../materials/surfaces'
import { aged } from '../../../../materials/oxidation'
import { northEdge, southEdge } from './map'
import { paving } from '../../../../materials/wet'
import { factory } from './factory'
import { fixtures } from './plan'

function crateSlat(
  shell: T.Group, finish: T.Material, color: T.Color, length: number,
  height: number, thickness: number, wear: () => number,
) {
  const geometry = new T.BoxGeometry(length, height, thickness, 6, 1, 1)
  const positions = geometry.attributes.position
  const tones = Array.from({ length: 7 }, () => 0.78 + wear() * 0.27)
  const edges = Array.from({ length: 7 }, () => wear() ** 2 * 0.012)
  const colors: number[] = []
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i)
    const y = positions.getY(i)
    const segment = Math.round((x / length + 0.5) * 6)
    const top = y > 0
    positions.setY(i, y + (top ? -edges[segment] : edges[6 - segment] * 0.4))
    const tone = tones[segment] * (top ? 1.08 : 0.78)
    colors.push(color.r * tone, color.g * tone, color.b * tone)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  const slat = new T.Mesh(geometry, finish)
  shell.add(slat)
  return slat
}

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
  pavingSteps(shell)
  factory(shell, scene)
  stair(shell, scene)
  frontages(shell, wall, tiles, shutter)
  light(scene,[3.12,2.13,1.28],'#ffdc98',4.7,3.1)
  if (salon.enabled) scene.add(salonMirror(salon.x, salon.z, low))
  if (salon.enabled) {
    const baked = !low && new URLSearchParams(location.search).get('bake') !== 'off'
    light(scene, [-2.87, 1.99, 2.16], '#ffe6bd', baked ? .68 : 3.85, 3.35)
    if (baked) salonKey(scene)
  }
  for (const side of [-1, 1]) {
    const runs = side === 1 ? [5, 2.34, -4.2, -7.42] : [4.09, 0.15, -5.23, -9.95]
    for (const z of runs) {
      box(shell, [side * 1.41, 1.63, z], [0.16, 3.26, 0.18], wall)
      const drain = riser(3.345, z > 2 ? '#875031' : '#645b49', z)
      drain.position.set(side * 1.33, -.015, z)
      if (side === 1) drain.rotation.y = Math.PI
      shell.add(drain)
      if (z === -5.23 || z === 5 || z === -4.2) {
        electrical(shell, side, z)
        feeds(shell, side, z)
      }
    }
    for (let i = 0; i < (side === 1 ? 5 : 3); i++) {
      const radius = 0.04 + 0.012 * (i % 3)
      const finish = [rust, iron, '#78776a'][i % 3]
      const p = pipe(20, radius, finish)
      p.position.set(side * (1.27 - i * 0.227), 2.85 + 0.16 * (i % 2), -12)
      hangPipe(p, radius, 3.31)
      pipeReturns(shell, p.position, radius, finish)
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
  overhangs(shell, wall)
  wiring(shell, r)
  roomServices(shell)

  hangingBoards(shell)
  const signs: [number, number, string, string, string][] = [
    [-1, 1.24, '\u6c38\u5b89\u7406\u9aee', '#982719', '#ffdfa0'],
    [1, -2.04, '\u751f\u8a18\u9eb5\u5bb6', '#efc677', '#8e1a10'],
    [-1, -5.72, '\u8dcc\u6253\u91ab\u9928', '#c8dfcc', '#1f3735'],
  ]
  signs.push(
    [1, 3.73, '\u96dc\u8ca8', '#decfad', '#2d473c'],
    [-1, 5.9, '\u4fee\u7406', '#31464a', '#e6dec4'],
    [1, 1.81, '\u58eb\u591a', '#a54932', '#eee2c1'],
    [-1, -.29, '\u6a13\u4e0a', '#d2bc89', '#5a231d'],
    [1, -3.57, '\u751f\u9eb5', '#eee0b6', '#a63828'],
    [-1, -4.25, '\u8a3a\u6240', '#eee4ce', '#233836'],
    [1, -6.22, '\u4e94\u91d1', '#374649', '#ffe4a4'],
    [-1, -8.19, '\u51fa\u79df', '#b28e5c', '#302521'],
    [1, -10.1, '\u8336\u8449', '#395f53', '#e0d8ad'],
    [-1, -11.42, '\u51fa\u53e3', '#ddd2ab', '#3a4642'],
  )
  for (const [s, z, text, bg, fg] of signs) {
    if (!salon.enabled && z === 1.24) continue
    const x = (text.length === 2 ? .83 + Math.sin(z)*.14 : 1.086) * s
    const height = text.length === 2 ? .57 + .09*Math.cos(z) : z === 1.24 ? 1.27 : z === -5.72 ? .86 : 1.09
    const width = z === -5.72 ? 0.34 : 0.452
    const y = (text.length === 2 ? 2.46+.045*Math.sin(z) : 2.525) - height / 2
    box(shell, [x, y, z], [width + 0.03, height + 0.055, 0.122], iron)
    const lit = neonEnabled && (z === 1.24 || z === -2.04)
    const board = lit ? neon(text, width, height, s > 0) : painted(text, width, height, bg, fg)
    board.position.set(x, y, lit ? z : z + 0.064)
    shell.add(board)
    if (board instanceof T.Mesh) {
      const reverse = board.clone()
      reverse.geometry = board.geometry.clone()
      reverse.rotation.y = Math.PI
      reverse.position.z = z - .064
      shell.add(reverse)
    }
    rod(shell, [x, y+height/2-.089, z], [1.5 * s, y+height/2-.089, z], 0.035, rust)
  }
  const header = enamel('\u751f\u8a18\u88fd\u9eb5\u5ee0', 1.96, 0.4, '#ffc36c', '#742318', .19)
  header.position.set(1.34, 2.32, -3)
  header.rotation.y = -Math.PI / 2
  shell.add(header)
  const [a, b, c, d] = fixtures[3]
  const crateWidth = b - a
  const crateLength = d - c
  const crateX = (a + b) / 2
  const crateZ = (c + d) / 2
  const boardThickness = 0.018
  const wear = random(73)
  const wood = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 })
  for (const [level, palette] of [
    ['#3f6254', '#506956', '#415e52', '#597361'],
    ['#86422d', '#aa593d', '#93482f', '#b16a4b'],
  ].entries()) {
    const finish = level === 0 ? '#364638' : '#653c29'
    const base = level * 0.34
    box(shell, [crateX, base + 0.047, crateZ], [crateWidth - 0.038, 0.022, crateLength - 0.038], finish)
    for (const x of [a + 0.037, b - 0.037])
      for (const z of [c + 0.037, d - 0.037])
        box(shell, [x, base + 0.17, z], [0.04, 0.34, 0.04], finish)

    const rows = level === 0 ? [0.078, 0.151, 0.224, 0.295] : [0.074, 0.144, 0.216, 0.296]
    for (const [row, center] of rows.entries()) {
      const height = [0.058, 0.042, 0.055, 0.068][row]
      for (const x of [a + boardThickness / 2, b - boardThickness / 2]) {
        const color = new T.Color(palette[row]).multiplyScalar(x < crateX ? 1 : 0.83)
        const board = crateSlat(shell, wood, color, crateLength, height, boardThickness, wear)
        board.position.set(x, base + center, crateZ)
        board.rotation.y = Math.PI / 2
      }
      for (const z of [c + boardThickness / 2, d - boardThickness / 2]) {
        const color = new T.Color(palette[row]).multiplyScalar(0.89)
        const board = crateSlat(shell, wood, color, crateWidth - 0.036, height, boardThickness, wear)
        board.position.set(crateX, base + center, z)
      }
    }
  }
  for (let i = 0; i < 240; i++) {
    const x = (r() > 0.5 ? 1 : -1) * (0.48 + r() * 0.85)
    const z = r() * 19 - 11
    const scrap = box(
      shell,
      [x, laneHeight(x,z) + .012, z],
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
  batch(shell, low)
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
