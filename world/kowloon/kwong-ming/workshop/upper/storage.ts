import * as T from 'three'
import { box, rod, wire, random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/canvas-map'

function shoppingBag(g: T.Group, x: number, y: number, z: number, color: string, size: number) {
  const geo = new T.SphereGeometry(1, 28, 22)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = p.getY(i), w = p.getZ(i)
    const fold = Math.sin(15 * Math.atan2(w, u) + 2 * v) + 0.42 * Math.sin(21 * v + w * 8)
    const taper = (1 - 0.44 * v) * (1 + 0.095 * fold)
    p.setXYZ(i, u * 0.094 * taper, v * 0.19, w * 0.129 * taper)
  }
  geo.computeVertexNormals()
  const plastic = new T.MeshPhongMaterial({ color, shininess: 19, specular: '#635354' })
  const bag = new T.Mesh(geo, plastic)
  bag.scale.setScalar(size)
  bag.position.set(x, y - size * 0.31, z)
  g.add(bag)
  for (const sign of [-1, 1]) {
    wire(g, [[x - 0.05, y - 0.21 * size, z + sign * 0.064], [x, y, z],
      [x + 0.06, y - 0.215 * size, z + sign * 0.043]], 0.011, plastic)
  }
}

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
  const y = floor + 1.73
  const frame = '#40382f'
  for (const z of [-5.32, -4.48, -3.66]) {
    box(g, [-10.68, y, z], [0.034, 0.84, 0.047], frame)
    rod(g, [-10.68, y - 0.32, z], [-10.15, y, z], 0.012, frame)
  }
  box(g, [-10.4, y, -4.49], [0.61, 0.036, 1.84], '#654737')
  box(g, [-10.09, y - 0.011, -4.49], [0.025, 0.056, 1.86], frame)
  storedQuilt(g, y + 0.02)
  for (const z of [-5.21, -3.74]) {
    box(g, [-10.39, y + 0.17, z], [0.49, 0.3, 0.284], '#a68150')
    box(g, [-10.14, y + 0.23, z], [0.013, 0.065, 0.16], '#d6cba6')
  }
  shoppingBag(g, -10.13, y - 0.02, -3.75, '#ab413b', 1.12)
  shoppingBag(g, -10.16, y - 0.02, -4.05, '#e2ba56', 0.87)
  shoppingBag(g, -10.24, y - 0.02, -5.19, '#e0d6bf', 0.98)
  const r = random(912)
  for (let i = 0; i < 6; i++) {
    const x = -10.14 + r() * 0.23, z = -3.72 - i * 0.31
    const h = 0.11 + r() * 0.14
    rod(g, [x, floor, z], [x, floor + h, z], 0.085, ['#874438', '#aca079', '#4b694f'][i % 3])
    rod(g, [x, floor + h, z], [x, floor + h + 0.012, z], 0.088, '#948e79')
  }
}
