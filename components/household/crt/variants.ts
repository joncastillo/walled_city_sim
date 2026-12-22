import type { Condition } from '../../../materials/condition'
import { glass as tubeGlass, conditionDetails } from './wear'
import * as T from 'three'
import { box, paint, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Case, mask, metal trim and phosphor tint. Each model shares one printed
// fascia and one glass material across every shelf where it appears.
export const finishes = [
  ['#67432b', '#49433c', '#aaa48d', '#525d60'],
  ['#40444a', '#25272b', '#c0c2bd', '#52657b'],
  ['#93856f', '#ded4b5', '#4d584f', '#6c837c'],
  ['#61211e', '#9b3730', '#d4c8a3', '#4c585b'],
]
const cache = new Map<number, T.MeshStandardMaterial>()

function fascia(model: number) {
  const saved = cache.get(model)
  if (saved) return saved
  const [, , trim] = finishes[model]
  const plate = new T.MeshStandardMaterial({ roughness: .58, map: canvasMap(96, 320, c => {
    c.fillStyle = model === 2 ? '#464e46' : '#201f1e'
    c.fillRect(0, 0, 96, 320)
    c.fillStyle = '#e5e0cd'
    c.textAlign = 'center'
    c.font = 'bold 10px sans-serif'
    c.fillText(['VHF   UHF', 'SOLID STATE', 'COLOUR', 'VHF   12'][model], 48, 14)
    for (const y of model % 2 ? [62] : [62, 151]) {
      for (let i = 0; i < 12; i++) {
        c.save()
        c.translate(48, y)
        c.rotate(i * Math.PI / 6)
        c.fillRect(-1, -38, 2, i % 3 ? 3 : 6)
        c.restore()
      }
    }
    c.fillStyle = '#0d0b0b'
    for (let y = 212; y < 297; y += 5) {
      if (model < 2) c.fillRect(9, y, 78, 3)
      else for (let x = 9; x < 87; x += 5) c.fillRect(x, y, 3, 3)
    }
    c.fillStyle = trim
    c.fillRect(8, 303, 80, 2)
  }) })
  cache.set(model, plate)
  return plate
}

export function face(tv: T.Group, model: number, condition: Condition) {
  const plate = fascia(model), tube = tubeGlass(finishes[model][3], condition)
  const [, , trim] = finishes[model]
  const black = '#171819'
  // A bowed tube tapering into its rounded mask, with continuous UVs.
  const surround = new T.Mesh(new T.RingGeometry(.91, 1, 64), paint(black))
  const rim = surround.geometry.attributes.position
  for (let i = 0; i < rim.count; i++) {
    const x = rim.getX(i), y = rim.getY(i)
    const scale = Math.hypot(x, y) / (x**8 + y**8)**.125
    rim.setXYZ(i, x * scale * .188, y * scale * .153, 0)
  }
  surround.position.set(-.052, .23, .1673)
  tv.add(surround)
  const glass = new T.PlaneGeometry(.375, .309, 24, 18)
  const p = glass.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / .1875, v = p.getY(i) / .1545
    const edge = Math.max(Math.abs(u), Math.abs(v))
    const taper = edge / (Math.pow(u ** 8 + v ** 8, 1 / 8) || 1)
    p.setXYZ(i, u * .176 * taper, v * .141 * taper, .0268 * (1 - u * u) * (1 - v * v))
  }
  glass.computeVertexNormals()
  const screen = new T.Mesh(glass, tube)
  screen.position.set(-.052, .23, .1675)
  tv.add(screen)
  const printed = new T.Mesh(new T.PlaneGeometry(.096, .32), plate)
  printed.position.set(.2, .23, .1555)
  tv.add(printed)
  const dial = (y: number, angle: number) => {
    if (y === .328 && (condition === 'damaged' || condition === 'broken')) {
      rod(tv, [.2, y, .155], [.2, y, .165], .008, '#857f70', 10)
      return
    }
    rod(tv, [.2, y, .155], [.2, y, .17], .03, trim, 20)
    rod(tv, [.2, y, .17], [.2, y, .178], .024, condition === 'repaired' && y === .328 ? '#f7e0aa' : black, 16)
    box(tv, [.2, y, .18], [.006, .045, .005], trim).rotation.z = angle
  }
  dial(.328, .47 + model * .82)
  if (model % 2 === 0) dial(.239, -.8)
  else for (let j = 0; j < 6; j++) {
    const x = .2 + (j % 3 - 1) * .026
    box(tv, [x, .258 - Math.floor(j / 3) * .035, .161], [.021, .026, .012], j ? trim : '#bb4c32')
  }
  for (let i = 0; i < 9; i++) box(tv, [.2, .099 + i * .01, .157], [.079, .002, .004], model === 0 ? trim : '#41403c')
  for (let i = 0; i < 13; i++) box(tv, [.252, .325, .055 - i * .016], [.004, .09, .007], black)
}

// The sectional-model cabinet already contains the set, two rotary knobs
// and aerial. Keep its original support and add only the recessed scale,
// convex screen and two tuner handles, all inside the cabinet footprint.
export function styleCabinet(cabinet: T.Object3D, seed: number, condition: Condition = 'used') {
  conditionDetails(cabinet, condition, true)
  const model = seed % finishes.length
  const [wood, mask, trim] = finishes[model]
  const plate = fascia(model), tube = tubeGlass(finishes[model][3], condition)
  for (const part of cabinet.children) {
    if (!(part instanceof T.Mesh)) continue
    if (part.material.name === 'darkwood') part.material = paint(mask)
    if (part.material.name === 'wood') part.material = paint(wood)
    if (part.material.name === 'black') part.material = paint(trim)
  }
  const screen = new T.Mesh(new T.PlaneGeometry(.27, .21, 8, 6), tube)
  const p = screen.geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / .135, v = p.getY(i) / .105
    p.setZ(i, .012 * (1 - u * u) * (1 - v * v))
  }
  screen.geometry.computeVertexNormals()
  screen.position.set(-.06, .83, .4163)
  cabinet.add(screen)
  const scale = new T.Mesh(new T.PlaneGeometry(.082, .276), plate)
  scale.position.set(.17, .814, .401)
  cabinet.add(scale)
  for (const h of [.9, .82]) {
    if (h === .9 && (condition === 'damaged' || condition === 'broken')) continue
    const angle = seed * h, x = .017 * Math.cos(angle), y = .017 * Math.sin(angle)
    rod(cabinet, [.17 - x, h - y, .432], [.17 + x, h + y, .432], .003, '#211e1c', 6)
  }
}
