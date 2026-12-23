import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { wire } from '../../../engine/objects'

// The sheet-steel case round a lit wall sign: a rolled frame proud of the face, a sloped rain hood,
// screws and a power lead. The sign face is the caller's. Origin at the back middle, facing +Z.
export function lightboxCase(o: T.Object3D, width: number, height: number, depth: number) {
  const steel = new T.MeshStandardMaterial({ color: '#57514a', roughness: .5, metalness: .55 })
  const rust = new T.MeshStandardMaterial({ color: '#6b3f24', roughness: .75, metalness: .3 })
  const add = (geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const m = new T.Mesh(geometry, material)
    m.position.set(x, y, z); o.add(m)
    return m
  }
  const bar = (w: number, h: number, d: number, x: number, y: number, z: number) =>
    add(new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * .35), steel, x, y, z)
  const rim = .022, x = width / 2 + rim / 2 - .006, y = height / 2 + rim / 2 - .006
  for (const s of [-1, 1]) {
    bar(rim, height + rim * 2 - .012, depth + .012, s * x, 0, (depth + .012) / 2)
    bar(width + rim * 2 - .012, rim, depth + .012, 0, s * y, (depth + .012) / 2)
    for (const at of [-.42, 0, .42]) add(new T.SphereGeometry(.0055, 10, 8), rust, s * x, at * height, depth + .012).scale.z = .6
  }
  bar(width + .09, .012, depth + .045, 0, y + .028, (depth + .045) / 2).rotation.x = .22
  const lead: [number, number, number][] = [[width * .3, y + .02, .012], [width * .36, y + .09, .016], [width * .62, y + .11, .01], [width * .66, y + .2, .006]]
  wire(o, lead, .006, '#191714')
}
