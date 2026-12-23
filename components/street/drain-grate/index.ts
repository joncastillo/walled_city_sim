import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { shopFinish } from '../../../materials/shop-finish'

// A cast iron gully grate set flush in the paving. Metres. The pivot is the middle of the grate at floor level;
// the long side runs along x and the bars run across it.
export function drainGrate(width = .47, depth = .24) {
  const g = new T.Group()
  const iron = shopFinish('castiron', .5, .25, '#ffffff', 2)
  const silt = new T.MeshStandardMaterial({ map: iron.map, color: '#1c1a14', roughness: .12 })
  const add = (geometry: T.BufferGeometry, finish: T.Material, x: number, y: number, z: number) => {
    const uv = geometry.attributes.uv, shift = x * 7 + z * 13
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .5 + shift, uv.getY(i) * .5 + shift * .3)
    const mesh = new T.Mesh(geometry, finish)
    mesh.position.set(x, y, z)
    g.add(mesh)
  }
  // Wet silt shows between the bars.
  add(new T.PlaneGeometry(width - .03, depth - .03).rotateX(-Math.PI / 2), silt, 0, .0015, 0)
  const rim = .026
  for (const s of [-1, 1]) {
    add(new RoundedBoxGeometry(width, .016, rim, 2, .004), iron, 0, .006, s * (depth - rim) / 2)
    add(new RoundedBoxGeometry(rim, .016, depth - rim * 2, 2, .004), iron, s * (width - rim) / 2, .006, 0)
  }
  const count = 9, span = width - rim * 2
  for (let i = 0; i < count; i++)
    add(new RoundedBoxGeometry(span / count * .56, .012, depth - rim * 2, 2, .0045), iron, (i + .5) / count * span - span / 2, .0065, 0)
  add(new RoundedBoxGeometry(span, .008, .014, 2, .003), iron, 0, .006, 0)
  // The bolts that hold the frame down.
  for (const x of [-1, 1]) for (const z of [-1, 1])
    add(new T.CylinderGeometry(.006, .007, .004, 8), iron, x * (width - rim) / 2, .015, z * (depth - rim) / 2)
  return g
}
