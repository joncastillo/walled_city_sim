import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, glow, rod, type XYZ } from '../../../engine/objects'
import { drape } from '../../../engine-project/drape'
import { canvasMap } from '../../../materials/canvas-map'
import { streetReflection } from '../../../materials/shop-reflection'

const files = import.meta.glob<string>('./paint/*.webp', { eager: true, query: '?url', import: 'default' })

export function taxi(bodyColor?: string, bare = false) {
  const g = new T.Group()
  const envMap = streetReflection()
  const red = new T.MeshPhysicalMaterial({ color: bodyColor ?? '#a52218', roughness: .34, metalness: .2, clearcoat: .8, clearcoatRoughness: .14, envMap, envMapIntensity: .7 })
  const chrome = new T.MeshStandardMaterial({ color: '#c4c3bd', roughness: .22, metalness: 1, envMap, envMapIntensity: .9 })
  const glass = new T.MeshStandardMaterial({ color: '#1b2a2b', roughness: .08, metalness: .2, envMap, envMapIntensity: 1 })
  const trim = '#211f1a'
  function rounded(at: XYZ, size: XYZ, finish: T.Material, radius = 0.04) {
    const panel = new T.Mesh(new RoundedBoxGeometry(...size, 2, radius), finish)
    panel.position.set(...at)
    g.add(panel)
  }
  rounded([0, 0.58, 0], [4.46, 0.61, 1.67], red, 0.09)
  rounded([-1.72, 0.866, 0], [1.01, 0.13, 1.62], red)
  const cabin = new T.BoxGeometry(2.92, 0.59, 1.57)
  const p = cabin.attributes.position
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) > 0) {
      p.setX(i, p.getX(i) * 0.62 - 0.1)
      p.setZ(i, p.getZ(i) * 0.84)
    }
  }
  cabin.computeVertexNormals()
  const windows = new T.Mesh(cabin, glass)
  windows.position.set(-0.16, 1.115, 0)
  g.add(windows)
  rounded([-0.26, 1.413, 0], [1.91, 0.085, 1.39], bodyColor ? red : chrome)
  if (!bodyColor) {
    const label = canvasMap(256, 80, (c) => {
      c.fillStyle = '#ede5c6'
      c.fillRect(0, 0, 256, 80)
      c.fillStyle = '#a3170e'
      c.font = 'bold 73px Arial'
      c.fillText('TAXI', 42, 67)
    })
    box(g, [-0.19, 1.53, 0], [0.18, 0.15, 0.46], new T.MeshBasicMaterial({ map: label }))
  }
  for (const s of [-1, 1]) {
    for (const [a, b] of [[-1.61, -1.16], [-0.23, -0.23], [1.29, 0.64]])
      rod(g, [a, 0.84, s * 0.78], [b, 1.408, s * 0.665], a < -1 ? 0.063 : 0.032, chrome)
    box(g, [0, 0.84, 0.821 * s], [4.21, 0.015, 0.024], chrome)
    box(g, [0, 0.51, 0.838 * s], [4.31, 0.037, 0.015], trim)
    for (const x of [-1.27, -0.22, 0.92]) {
      box(g, [x, 0.593, 0.836 * s], [0.007, 0.52, 0.004], '#471612')
      if (x < 0) box(g, [x + 0.16, 0.764, 0.85 * s], [0.154, 0.034, 0.034], chrome)
    }
    for (const x of [-1.42, 1.39]) {
      const hub = (a: number, b: number, radius: number, finish: string | T.Material) =>
        rod(g, [x, 0.31, a * s], [x, 0.31, b * s], radius, finish, 32)
      hub(0.721, 0.84, 0.362, '#231d1c')
      hub(0.704, 0.879, 0.31, '#171613')
      hub(0.879, 0.89, 0.196, chrome)
      hub(0.89, 0.901, 0.135, '#585650')
      hub(0.901, 0.92, 0.09, chrome)
    }
    rounded([s * 2.22, 0.404, 0], [0.16, 0.125, 1.665], chrome)
    box(g, [s * 2.305, 0.411, 0], [0.015, 0.054, 1.59], trim)
    box(g, [s * 2.316, 0.4, 0], [0.012, 0.117, 0.428], s === 1 ? '#f2eee5' : '#e1b934')
    box(g, [2.229, 0.68, s * 0.563], [0.047, 0.178, 0.369], glow('#ffedc6', 1.4))
    box(g, [-2.23, 0.69, s * 0.59], [0.039, 0.19, 0.371], '#74170e')
    rod(g, [0.96, 0.873, s * 0.738], [0.96, 0.961, s * 0.929], 0.024, trim)
    rounded([0.96, 0.99, s * 0.94], [0.13, 0.12, 0.19], chrome)
  }
  box(g, [2.234, 0.68, 0], [0.018, 0.199, 0.707], trim)
  for (let i = 0; i < 5; i++) box(g, [2.246, 0.6 + i * 0.04, 0], [0.011, 0.01, 0.69], chrome)
  // Private cars share the shape, each with its own paintings.
  return bare ? g : drape(g, files, !bodyColor ? 'taxi' : bodyColor === '#40586c' ? 'blue' : 'beige')
}
