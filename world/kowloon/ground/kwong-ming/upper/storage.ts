import { about } from '../../../../../engine/tag'
import { reclaimed } from '../../../../../materials/reclaimed'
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
    // Goods bulge the foot, and the film is drawn up into a gathered neck.
    const lump = v < .2 ? 1 + .13 * Math.sin(5 * u + 3 * w) * Math.sin(4 * v - 6 * w) : 1
    const neck = 1 - .5 * Math.max(0, (v - .55) / .45)
    const crinkle = 1 + .045 * Math.sin(31 * u + 17 * v) * Math.sin(27 * w - 23 * v)
    const k = taper * lump * neck * crinkle
    p.setXYZ(i, u * 0.094 * k, Math.max(v, -.86) * 0.19, w * 0.129 * k)
  }
  geo.computeVertexNormals()
  const plastic = new T.MeshPhongMaterial({ color, shininess: 19, specular: '#635354' })
  const bag = new T.Mesh(geo, plastic)
  bag.scale.setScalar(size)
  bag.position.set(x, y - size * 0.31, z)
  g.add(bag)
  // The knot and its two loose ears.
  const knot = new T.Mesh(new T.IcosahedronGeometry(.022 * size, 1), plastic)
  knot.position.set(x, y - size * .118, z)
  knot.scale.set(.9, .8, 1.2)
  g.add(knot)
  for (const sign of [-1, 1]) {
    const ear = new T.Mesh(new T.ConeGeometry(.02 * size, .075 * size, 5), plastic)
    ear.position.set(x, y - size * .085, z + sign * .03 * size)
    ear.rotation.x = sign * .9
    g.add(ear)
  }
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
  const first = g.children.length
  const y = floor + 2.0
  box(g,[-10.38,y,-4.54],[.59,.035,1.91],reclaimed())
  about(g, 'home-stored-quilt', () => { storedQuilt(g, y + 0.02) })
  for (const z of [-5.21, -3.74]) {
    box(g, [-10.39, y + 0.17, z], [0.49, 0.3, 0.284], '#a68150')
    box(g, [-10.14, y + 0.23, z], [0.013, 0.065, 0.16], '#d6cba6')
  }
  about(g, 'home-shopping-bags', () => { shoppingBag(g, -8.11, floor+1.75, -3.32, '#ab413b', .77)
  shoppingBag(g, -8.11, floor+1.75, -3.09, '#e2ba56', .73) })
  for (const part of g.children.slice(first)) part.userData.doc ??= 'home-boxes'
}
