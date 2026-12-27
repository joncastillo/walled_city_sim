import { about } from '../../../../../../engine/tag'
import { reclaimed } from '../../../../../materials/reclaimed'
import * as T from 'three'
import { box } from '../../../../../../engine/objects'
import { carrierBag } from '../../../../../components/household/carrier-bag'
import { canvasMap } from '../../../../../materials/canvas-map'

function storedQuilt(g: T.Group, y: number) {
  const cloth = canvasMap(512, 512, c => {
    c.fillStyle = '#e0d4b7'
    c.fillRect(0, 0, 512, 512)
    c.fillStyle = '#234479'
    for (let x = 0; x < 8; x++) {
      for (let j = 0; j < 8; j++) {
        if ((x + j) % 2 === 0) c.fillRect(x * 64, j * 64, 64, 64)
        else for (let k = 0; k < 6; k++) {
          const a = Math.PI * k / 3
          c.beginPath()
          c.ellipse(32 + x * 64 + 12 * Math.cos(a), 32 + j * 64 + 12 * Math.sin(a), 10, 4, a, 0, Math.PI * 2)
          c.fill()
        }
      }
    }
  })
  const shape = new T.PlaneGeometry(1.23, 1.12, 38, 44)
  const pos = shape.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i), v = pos.getY(i)
    const fold = 0.024 * Math.sin(u * 28 + 4 * v) + 0.013 * Math.cos(v * 21 - u * 18)
    const fall = Math.max(0, -v - 0.086 + 0.07 * Math.sin(6 * u))
    pos.setXYZ(i, Math.min(0.42, 0.324 - v) + fold,
      0.205 + fold - fall - Math.max(0, Math.abs(u) - 0.44), u)
  }
  shape.computeVertexNormals()
  const mesh = new T.Mesh(shape, new T.MeshStandardMaterial({ map: cloth, side: T.DoubleSide }))
  mesh.position.set(-10.46, y, -4.45)
  g.add(mesh)
}

export function storage(g: T.Group, floor: number) {
  const first = g.children.length
  const y = floor + 2.0
  box(g,[-10.38,y,-4.54],[.59,.035,1.91],reclaimed())
  about(g, 'home-stored-quilt', () => { storedQuilt(g, y + 0.02) })
  for (const z of [-5.21, -3.74]) {
    box(g, [-10.39, y + 0.17, z], [0.49, 0.3, 0.284], '#a68150')
    box(g, [-10.14, y + 0.23, z], [0.013, 0.065, 0.16], '#d6cba6')
  }
  about(g, 'home-shopping-bags', () => {
    for (const [z, color, seed] of [[-3.32, '#ab413b', 3], [-3.09, '#d9ad45', 8]] as const) {
      const bag = carrierBag({ color, seed, size: .8, greens: seed === 3 })
      bag.position.set(-8.11, floor + 1.78, z)
      bag.rotation.y = Math.PI / 2
      g.add(bag)
    }
  })
  for (const part of g.children.slice(first)) part.userData.doc ??= 'home-boxes'
}
