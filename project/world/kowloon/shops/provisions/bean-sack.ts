import * as T from 'three'
import { random, rod } from '../../../../../engine/objects'
import { paintedMap } from '../../../../materials/painted'
import { shelfTag } from '../../../../components/retail/shelf-tag'

// Mung beans are also sold loose: a hessian sack with its mouth rolled down, heaped full, a wooden scoop
// left in it and the price on a stick. Origin on the floor under its middle, front toward +Z.
export function beanSack() {
  const g = new T.Group(), r = random(5209)
  const weave = paintedMap('hessian', 'color')
  const cloth = new T.MeshStandardMaterial({ map: weave, bumpMap: weave, bumpScale: 3, color: '#c6ab78', roughness: 1,
    emissive: '#c6ab78', emissiveMap: weave, emissiveIntensity: .07, side: T.DoubleSide })
  const profile = [[0, .002], [.1, .004], [.135, .035], [.138, .085], [.122, .15], [.11, .2], [.113, .235]]
  const body = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 36), at = body.attributes.position
  // Creases where the filled cloth folds.
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), a = Math.atan2(z, x)
    const k = 1 + (.035 * Math.sin(a * 7 + y * 31) + .025 * Math.sin(a * 13 - y * 55)) * Math.min(1, y * 14)
    at.setXYZ(i, x * k, y, z * k * .9)
  }
  body.computeVertexNormals()
  // The painted weave is coarse, so it repeats round the sack.
  const tighten = (geometry: T.BufferGeometry, u: number, v: number) => {
    const uv = geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v)
  }
  tighten(body, 4, 1.6)
  g.add(new T.Mesh(body, cloth))
  for (const [y, radius, thick] of [[.236, .114, .012], [.224, .121, .009]]) {
    const roll = new T.Mesh(new T.TorusGeometry(radius, thick, 8, 36), cloth)
    tighten(roll.geometry, 14, 1)
    roll.position.y = y
    roll.rotation.x = Math.PI / 2
    roll.scale.y = .9
    g.add(roll)
  }
  const beans = ['#77883a', '#5e702a', '#8c9446'].map(color =>
    new T.MeshStandardMaterial({ color, roughness: .45, envMapIntensity: .4, emissive: color, emissiveIntensity: .12 }))
  const crown = new T.Mesh(new T.SphereGeometry(.108, 28, 8, 0, Math.PI * 2, 0, Math.PI / 2), beans[1])
  crown.position.y = .222
  crown.scale.set(1, .34, .9)
  g.add(crown)
  const bean = new T.SphereGeometry(.0042, 7, 5)
  const lie = (x: number, y: number, z: number) => {
    const piece = new T.Mesh(bean, beans[Math.floor(r() * 3)])
    piece.position.set(x, y, z)
    piece.rotation.set(r() - .5, r() * 3, r() - .5)
    piece.scale.set(1.3, .85, 1)
    g.add(piece)
  }
  for (let i = 0; i < 420; i++) {
    const d = Math.sqrt(r()) * .104, a = r() * 6.3
    lie(Math.cos(a) * d, .223 + .037 * Math.sqrt(Math.max(0, 1 - (d / .108) ** 2)), Math.sin(a) * d * .9)
  }
  // Spilt round the foot.
  for (let i = 0; i < 60; i++) {
    const d = .14 + r() ** 2 * .12, a = r() * 3.4 - .2
    lie(Math.cos(a) * d, .004, Math.sin(a) * d * .9)
  }
  const wood = new T.MeshStandardMaterial({ color: '#9a7446', roughness: .6 })
  wood.side = T.DoubleSide
  // A half-round scoop, its open side up, dug into the heap.
  const scoop = new T.Group()
  const shell = new T.Mesh(new T.CylinderGeometry(.028, .022, .07, 16, 1, true, Math.PI, Math.PI), wood)
  shell.rotation.z = Math.PI / 2
  const end = new T.Mesh(new T.CircleGeometry(.028, 12, Math.PI, Math.PI), wood)
  end.rotation.y = Math.PI / 2
  end.position.x = -.035
  scoop.add(shell, end)
  scoop.position.set(.03, .272, .02)
  scoop.rotation.set(0, .65, .2)
  g.add(scoop)
  rod(g, [.054, .266, .002], [.128, .296, -.054], .0075, wood, 8)
  rod(g, [-.055, .22, -.02], [-.06, .36, -.02], .0035, wood, 6)
  const price = shelfTag('\u7da0\u8c46', '$2.5 \u65a4', .12)
  price.position.set(-.06, .372, -.015)
  g.add(price)
  return g
}
