import * as T from 'three'
import { rod, wire, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { greens, rice, steamedFish } from './supper-food'
import { plain } from '../worn-kit'

// Supper for three: rice bowls with chopsticks, greens and a steamed fish to share, soy sauce and a pot of tea.
// Blue and white ware of the cheap sort. Metres, on a table top at y 0.

let ware: T.MeshStandardMaterial | undefined
// The picture runs round the outside; the foot and the inside stay white.
export function china() {
  return ware ??= new T.MeshStandardMaterial({ roughness: .16, side: T.DoubleSide, map: canvasMap(512, 128, c => {
    c.fillStyle = '#dde2da'
    c.fillRect(0, 0, 512, 128)
    c.fillStyle = '#2c4f86'
    // Rows run from the foot (bottom of the picture) over the lip.
    for (const [y, h] of [[108, 4], [66, 4], [56, 3]]) c.fillRect(0, y, 512, h)
    for (let i = 0; i < 12; i++) {
      const x = i * 512 / 12 + 20
      for (let k = 0; k < 5; k++) {
        c.beginPath()
        c.ellipse(x + Math.cos(k * 1.26) * 9, 87 + Math.sin(k * 1.26) * 9, 7, 4, k * 1.26, 0, 7)
        c.fill()
      }
      c.fillRect(x + 14, 86, 14, 3)
    }
  }) })
}
export const turned = (profile: number[][], sides = 32) => new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), sides)
function add(g: T.Object3D, geometry: T.BufferGeometry, material: T.Material, at: XYZ) {
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(...at)
  g.add(mesh)
  return mesh
}

export const bowlShape = () => turned([[0, .004], [.024, .004], [.025, 0], [.03, 0], [.031, .008], [.046, .022], [.058, .046], [.061, .056], [.058, .057], [.053, .045], [.04, .024], [.02, .012], [0, .011]])
// Shade the well on the plate itself, fading back to clean china at the rim.
function plate(r: number, long: boolean) {
  const profile = [[0, .004], [r * .6, .004], [r * .62, 0], [r * .7, 0], [r, .018], [r * .97, .021]]
  for (let i = 16; i >= 0; i--) profile.push([r * .68 * i / 16, .007 + .001 * i / 16])
  const geometry = turned(profile, 40)
  const pos = geometry.getAttribute('position'), colors = []
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i)
    const distance = Math.hypot(x / .054, z / (long ? .029 : .047))
    const shade = i % profile.length < 6 ? 1 : .42 + .58 * T.MathUtils.smoothstep(distance, .36, 1.18)
    colors.push(shade, shade, shade * .98)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const glaze = china().clone()
  glaze.vertexColors = true
  // Keep the blue pattern on the outside despite the extra rings inside.
  const uv = geometry.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) {
    const row = i % profile.length
    uv.setY(i, row < 6 ? row / 7 : 1 - (profile.length - 1 - row) / 112)
  }
  return new T.Mesh(geometry, glaze)
}

export function supper() {
  const g = new T.Group()
  for (const [i, angle] of [-2.5, -.35, 1.6].entries()) {
    const x = Math.cos(angle) * .215, z = Math.sin(angle) * .215
    add(g, bowlShape(), china(), [x, 0, z])
    if (i !== 1) {
      const serving = rice(i + 1)
      serving.position.set(x, 0, z)
      g.add(serving)
    }
    const side = new T.Vector3(-Math.sin(angle), 0, Math.cos(angle))
    const out = new T.Vector3(Math.cos(angle), 0, Math.sin(angle))
    for (const gap of [.072, .081]) {
      const end = out.clone().multiplyScalar(.285).addScaledVector(side, gap)
      const joint = end.clone().addScaledVector(out, -.022)
      const tip = joint.clone().addScaledVector(out, -.14)
      joint.y = end.y = .0036
      tip.y = .0021
      const mid = joint.clone().lerp(tip, .5)
      const shaft = new T.CylinderGeometry(.0019, .0034, joint.distanceTo(tip) - .0002, 10)
      const stick = add(g, shaft, plain('#a87a48', .45), [mid.x, mid.y, mid.z])
      stick.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), tip.sub(joint).normalize())
      rod(g, [end.x, end.y, end.z], [joint.x, joint.y, joint.z], .0035, plain('#7a1f18', .35), 10)
    }
  }
  const vegetables = greens(), fish = steamedFish()
  vegetables.position.set(.017, 0, .065)
  fish.position.set(.042, 0, -.103)
  vegetables.add(plate(.082, false))
  const oval = plate(.09, true)
  oval.scale.z = .8
  fish.add(oval)
  g.add(vegetables, fish)

  // Soy sauce in a glass bottle with a red cap.
  const bottle = turned([[0, 0], [.022, 0], [.023, .008], [.023, .075], [.009, .1], [.009, .112], [0, .112]], 20)
  add(g, bottle, plain('#2a1408', .08), [-.12, 0, -.04])
  add(g, turned([[.0238, .032], [.0238, .066]], 20), plain('#d9c9a0', .7), [-.12, 0, -.04])
  rod(g, [-.12, .1121, -.04], [-.12, .124, -.04], .0105, plain('#8f2218', .35), 16)
  // The teapot: round belly, lid and knob, spout and a cane handle over the top.
  const pot: XYZ = [-.135, 0, .056]
  add(g, turned([[0, 0], [.038, 0], [.058, .022], [.063, .046], [.054, .07], [.032, .083], [.028, .084], [.026, .09], [.012, .096], [0, .097]]), china(), pot)
  add(g, new T.SphereGeometry(.009, 12, 8), plain('#2c4f86', .2), [pot[0], .102, pot[2]])
  wire(g, [[pot[0] - .052, .035, pot[2]], [pot[0] - .08, .055, pot[2]], [pot[0] - .09, .078, pot[2]]], .0085, plain('#dde2da', .16))
  wire(g, [[pot[0] - .046, .066, pot[2]], [pot[0] - .044, .125, pot[2]], [pot[0], .148, pot[2]], [pot[0] + .044, .125, pot[2]], [pot[0] + .046, .066, pot[2]]], .0045, plain('#8a6a3c', .6))
  return g
}
