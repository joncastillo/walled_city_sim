import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { canvasMap } from '../../../materials/canvas-map'
import { scan } from '../../../materials/scans'
import { random, type XYZ } from '../../../../engine/objects'

// Rounded parts and worn finishes shared by the household furniture. Metres.

// A box with eased edges, its texture running along its longest side at true scale.
export function softBox(parent: T.Object3D, position: XYZ, size: XYZ, material: T.Material, radius = .004, tile = .6) {
  const geometry = new RoundedBoxGeometry(...size, 2, Math.min(radius, Math.min(...size) * .45))
  const { position: at, normal, uv } = geometry.attributes
  for (let i = 0; i < uv.count; i++) {
    const n = [Math.abs(normal.getX(i)), Math.abs(normal.getY(i)), Math.abs(normal.getZ(i))]
    const face = n.indexOf(Math.max(...n))
    const [long, short] = [0, 1, 2].filter(axis => axis !== face).sort((a, b) => size[b] - size[a])
    const point = [at.getX(i), at.getY(i), at.getZ(i)]
    uv.setXY(i, point[long] / tile + position[0] * 3.1 + position[1], point[short] / tile + position[2] * 2.3)
  }
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(...position)
  parent.add(mesh)
  return mesh
}

const made = new Map<string, T.MeshStandardMaterial>()
const kept = (key: string, make: () => T.MeshStandardMaterial) => made.get(key) ?? made.set(key, make()).get(key)!

// Varnished table timber from a photo scan, tinted.
// The scan is dark, so lift brightens the tint past white.
export const lacquer = (tint = '#b0704a', roughness = .5, lift = 2.4) => kept('wood' + tint + roughness + lift, () => {
  const { map, normalMap, roughnessMap } = scan('wood_table_001')
  return new T.MeshStandardMaterial({ map, normalMap, roughnessMap, color: new T.Color(tint).multiplyScalar(lift), roughness: roughness * 1.3, envMapIntensity: .25 })
})

// Painted steel, chipped to the dark metal and freckled with rust.
export const chipped = (color: string) => kept('steel' + color, () => {
  const map = canvasMap(256, 256, c => {
    const r = random(313)
    c.fillStyle = color
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 520; i++) {
      const x = r() * 256, y = r() * 256, s = .6 + r() ** 4 * 9
      c.fillStyle = ['#5a3218b0', '#2c2a2690', '#c8c4b430', '#00000018'][i % 4]
      c.beginPath()
      c.ellipse(x, y, s, s * (.3 + r() * .7), r() * 3, 0, 7)
      c.fill()
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: .48, metalness: .35 })
})

// Fine scuffs and speckle on a near white ground, for worn vinyl and enamel under a colour of their own.
let speckle: T.Texture | undefined
export const scuffs = () => speckle ??= canvasMap(256, 256, c => {
  const r = random(52)
  c.fillStyle = '#f2eee8'
  c.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 1600; i++) {
    c.fillStyle = i % 3 ? '#3a2a1c30' : '#ffffff70'
    c.fillRect(r() * 256, r() * 256, 1 + r() * r() * 9, 1)
  }
})

export const plain = (color: string, roughness = .5, metalness = 0) =>
  kept('plain' + color + roughness + metalness, () => new T.MeshStandardMaterial({ color, roughness, metalness }))
