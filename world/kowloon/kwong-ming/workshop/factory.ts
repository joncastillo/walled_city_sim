import { mixer, cutter } from '../../../../components/props/noodle-machines'
import { accounts } from './accounts'
import { flourDust } from './flour-dust'
import { reclaimed } from '../../../../materials/reclaimed'
import { wallFinish } from '../../../../materials/wall-finish'
import * as T from 'three'
import { box, rod, glow, random, light, paint, wire } from '../../../../engine/objects'
import { fixtures, noodleBay } from './plan'
import { noodleTray } from './stock'
import { factoryStock } from './factory-stock'
import { flourFinishes } from './flour'

export function factory(parent: T.Group, scene: T.Scene) {
  const group=new T.Group()
  parent.add(group)
  const tile = wallFinish('tile', 99, '#b9b9a5', .23),
    wood = reclaimed(2),
    metal = '#424843'
  const flour = flourFinishes()
  const {inner,rear,north,south}=noodleBay
  box(group, [(inner+rear)/2,-.05,(north+south)/2], [rear-inner,.1,south-north], flour.floor)
  box(group, [5.58, 1.5, -3], [0.16, 3, 4.65], tile)
  for (const z of [-0.595, -5.405]) box(group, [3.52, 1.5, z], [4.05, 3, 0.16], tile)
  box(group, [3.6, 3, -3], [3.8, 0.12, 4.65], metal)
  for (const [i, [a, b, c, d]] of fixtures.slice(0, 3).entries()) {
    box(group, [(a + b) / 2, 0.85, (c + d) / 2], [b - a, 0.09, d - c], wood)
    const top = box(group, [(a + b) / 2, 0.902, (c + d) / 2], [b - a - 0.04, 0.016, d - c - 0.04], flour.bench)
    if (a === fixtures[1][0]) {
      top.material = prepSurface()
      const uv = top.geometry.getAttribute('uv')
      for (let i = 0; i < uv.count; i++) {
        if (i < 8 || i >= 12) uv.setXY(i, 0.001, 0.999)
      }
    }
    if (i === 0)
      box(group, [(a + b) / 2, 0.923, d - 0.036], [b - a - 0.05, 0.057, 0.042], flour.cast)
    for (const x of [a + 0.06, b - 0.06])
      for (const z of [c + 0.06, d - 0.06]) box(group, [x, 0.4, z], [0.086, 0.8, 0.086], metal)
  }
  roller(group, flour.cast, flour.steel)
  const kneader=mixer(flour.cast,flour.steel)
  kneader.scale.setScalar(.88)
  kneader.position.set(4.971,.949,-3.95)
  group.add(kneader)
  const handCut=cutter(new T.MeshStandardMaterial({color:'#466042'}),flour.steel)
  handCut.position.set(4.98,.9475,-1.96)
  group.add(handCut)
  factoryStock(group, wood, metal)
  workbench(group, flour.bench)
  noodleTray(group)
  accounts(group)
  flourDust(group)
  box(group, [3.6, 2.24, -4.4], [1.48, 0.1, 0.23], metal)
  box(group, [3.6, 2.17, -4.4], [1.45, 0.04, 0.165], glow('#fff2c9', 3))
  light(scene, [3.49, 1.99, -3.96], '#ffcd88', 6, 4.7)
}

function prepSurface() {
  const canvas = document.createElement('canvas')
  const length = 1024, width = 256
  canvas.width = width
  canvas.height = length
  const ctx = canvas.getContext('2d')!
  const r = random(714)
  const edges = [0, 67, 148, 207, width]
  const tones = ['#8c6b48', '#aa8257', '#99734e', '#a78055']
  for (let board = 0; board < tones.length; board++) {
    const left = edges[board], right = edges[board + 1]
    ctx.fillStyle = tones[board]
    ctx.fillRect(left, 0, right - left, length)
    for (let i = 0; i < 180; i++) {
      const x = left + 2 + r() * (right - left - 4)
      const y = r() * length
      const run = 24 + r() * 290
      ctx.strokeStyle = r() < 0.55 ? '#533823' : '#dcc09a'
      ctx.globalAlpha = 0.04 + r() * 0.19
      ctx.lineWidth = 0.5 + r() * 1.3
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.quadraticCurveTo(x + r() * 4 - 2, y + run * 0.55, x, y + run)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
    if (board === 0) continue
    ctx.strokeStyle = '#654831'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(left, 0)
    for (let y = 32; y <= length; y += 32) ctx.lineTo(left + r() * 1.6 - 0.8, y)
    ctx.stroke()
  }
  // Flour trails from the cutting board toward the working edge.
  for (let i = 0; i < 130; i++) {
    const x = 18 + r() * 105
    const y = 375 + (x - 60) * 0.38 + (r() + r() - 1) * 102
    const radius = 2 + r() * 13
    const dust = ctx.createRadialGradient(x, y, 0, x, y, radius)
    dust.addColorStop(0, 'rgba(225,207,170,0.27)')
    dust.addColorStop(1, 'rgba(225,207,170,0)')
    ctx.fillStyle = dust
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  }
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  return new T.MeshLambertMaterial({ map: texture })
}

function roller(group: T.Group, cast: T.Material, steel: T.Material) {
  const iron = '#353732'
  box(group, [3.26, 0.968, -4.91], [1.07, 0.115, 0.66], cast)
  for (const x of [2.84, 3.68]) {
    box(group, [x, 1.235, -4.91], [0.145, 0.46, 0.59], cast)
    const rib = box(group, [x, 1.315, -4.98], [0.094, 0.24, 0.39], cast)
    rib.rotation.x = 0.24
    for (const y of [1.19, 1.37]) {
      box(group, [x, y, -4.75], [0.17, 0.159, 0.179], cast)
      rod(group, [x - 0.09, y, -4.75], [x + 0.09, y, -4.75], 0.063, steel, 16)
      for (const z of [-4.81, -4.69]) {
        rod(group, [x - 0.086, y + 0.05, z], [x + 0.086, y + 0.05, z], 0.014, iron, 6)
      }
    }
  }
  rod(group, [2.9, 1.37, -4.75], [3.62, 1.37, -4.75], 0.084, steel, 24)
  rod(group, [2.9, 1.19, -4.75], [3.62, 1.19, -4.75], 0.084, steel, 24)
  rod(group, [2.86, 1.48, -4.79], [3.65, 1.48, -4.79], 0.026, cast, 12)
  feedHopper(group, cast, steel)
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

function feedHopper(group: T.Group, cast: T.Material, steel: T.Material) {
  const upper: T.Vector3Tuple[] = [[2.83, 1.68, -4.85], [3.69, 1.68, -4.85],
    [3.69, 1.85, -5.22], [2.83, 1.85, -5.22]]
  const lower: T.Vector3Tuple[] = [[2.94, 1.43, -4.88], [3.58, 1.43, -4.88],
    [3.58, 1.48, -5.02], [2.94, 1.48, -5.02]]
  const points: number[] = []
  const uv: number[] = []
  const index: number[] = []
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    points.push(...upper[i], ...upper[j], ...lower[i], ...lower[j])
    uv.push(0, 1, 1, 1, 0, 0, 1, 0)
    const a = i * 4
    index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
    rod(group, upper[i], upper[j], 0.011, cast)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const sheet = steel.clone()
  sheet.side = T.DoubleSide
  group.add(new T.Mesh(geometry, sheet))
  box(group, [3.26, 1.444, -4.958], [0.66, 0.042, 0.146], cast)
  for (const x of [2.93, 3.59])
    rod(group, [x, 1.40, -5.15], [x, 1.66, -5.15], 0.031, cast)
}

function workbench(group: T.Group, bench: T.Material) {
  box(group, [4.99, 0.929, -3.95], [0.55, 0.04, 0.62], bench)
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
  for (let i = 0; i < 50; i++) {
    const x = 3.46 + Math.floor(i / 17) * 0.31 + (r() - 0.5) * 0.29
    const z = -1.25 + (r() - 0.5) * 0.27
    const y = 0.945 + r() * 0.065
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
