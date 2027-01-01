import * as T from 'three'
import { rod } from '../../../../../engine/objects'
import { paintedMap } from '../../../../materials/painted'
import { shelfTag } from '../../../../components/retail/shelf-tag'
import { mungHeap } from './mung-heap'
import { mungSpill } from './mung-spill'

// Mung beans are also sold loose: a hessian sack with its mouth rolled down, heaped full, a wooden scoop
// left in it and the price on a stick. Origin on the floor under its middle, front toward +Z.
export function beanSack() {
  const g = new T.Group()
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
  g.add(mungHeap(), mungSpill())
  const wood = new T.MeshStandardMaterial({ color: '#9a7446', roughness: .6 })
  wood.side = T.DoubleSide
  // A half-round scoop, its open side up, resting on the heap.
  const scoop = new T.Group()
  const shell = new T.Mesh(new T.CylinderGeometry(.028, .022, .07, 16, 1, true, Math.PI, Math.PI), wood)
  shell.rotation.z = Math.PI / 2
  const end = new T.Mesh(new T.CircleGeometry(.022, 16, Math.PI, Math.PI), wood)
  end.rotation.y = Math.PI / 2
  end.position.x = .035
  scoop.add(shell, end)
  scoop.position.set(.03, .2917, .02)
  scoop.rotation.set(0, .65, .2)
  g.add(scoop)
  rod(scoop, [.03505, -.011, 0], [.121, -.011, 0], .0075, wood, 8)
  rod(g, [-.055, .2522, -.02], [-.06, .36, -.02], .0035, wood, 6)
  const price = shelfTag('\u7da0\u8c46', '$2.5 \u65a4', .12)
  price.position.set(-.06, .372, -.015)
  g.add(price)
  return g
}
