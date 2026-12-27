import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { batch, box, glow, light, paint, random, rod, wire } from '../../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { worn } from '../../../../materials/surfaces'

const wood = '#6c4935'
const cutWood = '#967453'
const frame = '#322f2a'

function rubberStock(g: T.Group, iron: T.Material) {
  const colors = ['#a44749', '#8d373e', '#ad5054', '#773039']
  const rubber = colors.map(color => new T.MeshStandardMaterial({ color, roughness: 0.64 }))
  const profile = [
    [0.0, 0.064], [0.026, 0.063], [0.032, 0.075], [0.031, 0.104], [0.024, 0.115],
    [0.032, 0.119], [0.037, 0.107], [0.038, 0.078], [0.060, 0.074], [0.086, 0.053],
    [0.103, 0.024], [0.116, 0.013], [0.114, 0.004], [0.103, 0], [0.096, 0.018],
    [0.076, 0.044], [0.048, 0.054], [0.0, 0.054],
  ]
  const shape = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 24)
  function cup(x: number, y: number, z: number, tone: number, scale: number, tilt = 0) {
    const part = new T.Mesh(shape.clone(), rubber[tone])
    part.position.set(x, y, z)
    part.rotation.z = tilt
    part.scale.setScalar(scale)
    g.add(part)
  }
  const r = random(125)
  for (let i = 0; i < 10; i++) {
    cup(-1.02 + i % 4 * 0.215, 1.41 + Math.floor(i / 4) * 0.082, -1.21 + Math.floor(i / 4) * 0.076,
      i % 4, 0.83 + r() * 0.20, (r() - 0.5) * 0.30)
  }
  shape.dispose()
  box(g, [-0.70, 1.24, -1.03], [0.90, 0.35, 0.55], '#866043')
  box(g, [-0.70, 1.33, -0.749], [0.28, 0.11, 0.008], '#a18460')
  box(g, [-0.70, 1.073, -1.03], [1.02, 0.037, 0.64], wood)
  for (const x of [-1.18, -0.23]) {
    box(g, [x, 0.54, -0.99], [0.063, 1.08, 0.59], frame)
    box(g, [x, 1.84, -1.32], [0.071, 1.45, 0.061], frame)
  }
  for (let i = 0; i < 3; i++) {
    const pack = box(g, [-0.72 + i * 0.04, 0.16 + i * 0.15, -1.04],
      [0.68, 0.143, 0.48], i % 2 ? '#898374' : '#676b6b')
    pack.rotation.y = (r() - 0.5) * 0.24
  }
  for (const [x, z] of [[-0.69, 0.06], [0.82, 0.06], [-0.69, 0.84], [0.82, 0.84]])
    box(g, [x, 0.46, z], [0.064, 0.92, 0.063], iron)
  box(g, [0.065, 0.935, 0.45], [1.64, 0.053, 0.95], cutWood)
  box(g, [0.065, 0.891, 0.45], [1.56, 0.053, 0.88], wood)
  box(g, [0.065, 0.344, 0.13], [1.51, 0.064, 0.072], iron)
  const sheet = box(g, [-0.12, 0.968, 0.55], [0.90, 0.017, 0.62], rubber[2])
  sheet.rotation.y = 0.10
  for (let i = 0; i < 10; i++) {
    const offcut = box(g, [0.44 + r() * 0.37, 0.971 + i * 0.0012, 0.36 + r() * 0.35],
      [0.04 + r() * 0.14, 0.01, 0.045 + r() * 0.11], rubber[i % 4])
    offcut.rotation.y = r() * 4
  }
  wire(g, [[-0.22, 0.987, 0.53], [-0.24, 0.988, 0.40], [-0.31, 0.988, 0.31]], 0.009, iron)
  wire(g, [[-0.325, 0.988, 0.51], [-0.24, 0.987, 0.40], [-0.18, 0.988, 0.32]], 0.009, iron)
  for (const x of [-0.188, -0.312]) {
    const grip = new T.Mesh(new T.TorusGeometry(0.021, 0.006, 6, 12), paint('#292a26'))
    grip.position.set(x, 0.991, 0.305)
    grip.rotation.x = Math.PI / 2
    g.add(grip)
  }
}

function press(g: T.Group, iron: T.Material) {
  const grease = aged('#484844')
  const steel = aged('#77716a')
  const x = 0.94, z = -1.03
  box(g, [x, 0.11, z], [0.83, 0.21, 0.66], iron)
  for (const dx of [-0.34, 0.34]) {
    box(g, [x + dx, 1.02, z - 0.11], [0.13, 1.66, 0.32], iron)
    box(g, [x + dx, 0.65, z + 0.012], [0.17, 0.82, 0.26], grease)
    for (const y of [0.34, 0.56, 1.32, 1.68])
      rod(g, [x + dx, y, z + 0.16], [x + dx, y, z + 0.19], 0.029, steel, 6)
  }
  box(g, [x, 1.76, z], [0.78, 0.24, 0.53], iron)
  box(g, [x, 0.93, z + 0.05], [0.74, 0.09, 0.55], grease)
  rod(g, [x, 0.97, z + 0.14], [x, 1.02, z + 0.14], 0.158, steel, 22)
  rod(g, [x, 1.37, z + 0.14], [x, 1.68, z + 0.14], 0.087, steel, 16)
  rod(g, [x, 1.22, z + 0.14], [x, 1.41, z + 0.14], 0.043, grease, 16)
  rod(g, [x, 1.16, z + 0.14], [x, 1.227, z + 0.14], 0.146, grease, 20)
  for (const dx of [-1, 1])
    wire(g, [[x + 0.19 * dx, 1.83, z], [x + 0.40 * dx, 1.93, z - 0.14],
      [x + 0.47 * dx, 1.29, z - 0.17]], 0.016, steel)
  rod(g, [x + 0.22, 1.56, z + 0.23], [x + 0.50, 1.88, z + 0.32], 0.02, steel)
  rod(g, [x + 0.50, 1.88, z + 0.32], [x + 0.60, 1.99, z + 0.35], 0.032, frame)
}

export function preview(scene: T.Scene, camera: T.PerspectiveCamera, canvas: HTMLCanvasElement) {
  const room = new T.Group()
  const wall = worn('plaster', 169)
  const iron = aged('#49433c')
  scene.background = new T.Color('#202428')
  box(room, [0, -0.05, 0.12], [3.7, 0.1, 3.50], worn('paving', 44))
  box(room, [0, 1.39, -1.71], [3.7, 2.78, 0.15], wall)
  box(room, [-1.92, 1.39, -0.18], [0.14, 2.78, 2.91], wall)
  box(room, [1.92, 1.39, -0.48], [0.14, 2.78, 2.32], wall)
  const flight = box(room, [-0.70, 1.62, -1.42], [2.47, 0.25, 0.51], wall)
  flight.rotation.z = -0.57
  for (let i = 0; i < 6; i++) {
    box(room, [-1.67 + i * 0.38, 2.32 - i * 0.245, -1.43], [0.4, 0.13, 0.52], wall)
  }
  for (const [r, z] of [[0.30, -1.48], [0.23, -1.42], [0.175, -1.37]]) {
    const belt = new T.Mesh(new T.TorusGeometry(r, 0.039, 9, 28), paint('#353637'))
    belt.position.set(-1.43, 2.14, z)
    room.add(belt)
  }
  rod(room, [-1.39, 0.57, -0.28], [-1.39, 0.63, -0.28], 0.225, wood, 20)
  for (const angle of [0, 2.1, 4.2]) {
    const dx = Math.cos(angle), dz = Math.sin(angle)
    rod(room, [-1.39 + dx * 0.21, 0.01, -0.28 + dz * 0.21],
      [-1.39 + dx * 0.154, 0.58, -0.28 + dz * 0.154], 0.022, iron)
  }
  rubberStock(room, iron)
  press(room, iron)
  box(room, [-0.59, 2.42, 0.16], [1.10, 0.039, 0.095], glow('#faf0d6', 2.0))
  batch(room)
  scene.add(room, new T.HemisphereLight(0xb3c7df, 0x62493c, 0.46))
  light(scene, [-0.79, 2.34, 0.28], '#ffdab3', 10, 5.5)
  light(scene, [1.17, 2.22, -0.31], '#9cbded', 6.3, 4.4)
  canvas.setAttribute('data-orbit', '')
  camera.position.set(0.72, 1.58, 1.58)
  const orbit = new OrbitControls(camera, canvas)
  orbit.target.set(-0.10, 1.19, -0.59)
  orbit.minDistance = 1.5
  orbit.maxDistance = 5.6
  orbit.minAzimuthAngle = -0.53
  orbit.maxAzimuthAngle = 0.71
  orbit.maxPolarAngle = 1.54
  orbit.enableDamping = true
  orbit.update()
  return () => orbit.update()
}
