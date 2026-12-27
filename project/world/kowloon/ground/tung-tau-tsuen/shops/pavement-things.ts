import * as T from 'three'
import { box, random } from '../../../../../../engine/objects'
import { paintedMap } from '../../../../../materials/painted'

// Iron covers let into the slabs, and what was dropped round them: newspaper, peel and a flattened carton.
export function pavementThings(g: T.Group, curb: number) {
  const r = random(611)
  const iron = new T.MeshStandardMaterial({ color: '#4a443a', roughness: .55, metalness: .6, bumpMap: paintedMap('castiron', 'color'), bumpScale: 2 })
  const rim = new T.MeshStandardMaterial({ color: '#2b2720', roughness: .8, metalness: .4 })
  const paper = new T.MeshStandardMaterial({ color: '#b9b3a0', roughness: 1, bumpMap: paintedMap('newsprint', 'color'), side: T.DoubleSide })
  const peel = new T.MeshStandardMaterial({ color: '#b8671c', roughness: .7 })
  const card = new T.MeshStandardMaterial({ color: '#8a6c46', roughness: 1 })
  const disc = (x: number, z: number, radius: number, y: number, m: T.Material) => {
    const d = new T.Mesh(new T.CircleGeometry(radius, 28).rotateX(-Math.PI / 2), m)
    d.position.set(x, y, z); g.add(d)
  }
  for (const [x, z] of [[-22.4, curb * .45], [-16.1, curb * .7], [-7.8, curb * .4], [1.6, curb * .65], [13.2, curb * .5]]) {
    disc(x, z, .34, .0035, rim); disc(x, z, .29, .0055, iron)
    for (let i = -3; i <= 3; i++) box(g, [x + i * .072, .007, z], [.026, .003, Math.sqrt(.07 - (i * .072) ** 2) * 1.6], rim)
    for (const s of [-1, 1]) box(g, [x + s * .2, .008, z], [.05, .004, .018], rim)
  }
  for (let i = 0; i < 150; i++) {
    const x = -27 + r() * 54, z = r() < .6 ? curb + .2 + r() * r() * .5 : -.1 - r() * r() * .6, kind = r()
    if (kind < .55) {
      const sheet = new T.PlaneGeometry(.05 + r() * .16, .05 + r() * .12, 3, 2), p = sheet.attributes.position
      for (let k = 0; k < p.count; k++) p.setZ(k, r() * .014)
      sheet.computeVertexNormals()
      const m = new T.Mesh(sheet.rotateX(-Math.PI / 2), paper)
      m.position.set(x, .004, z); m.rotation.y = r() * 6.3; g.add(m)
    } else if (kind < .85) {
      const m = new T.Mesh(new T.SphereGeometry(.028 + r() * .014, 8, 4, 0, 2 + r() * 3, 0, 1.4), peel)
      m.position.set(x, -.004, z); m.scale.y = .6; m.rotation.y = r() * 6.3; g.add(m)
    } else box(g, [x, .008, z], [.14 + r() * .18, .012, .1 + r() * .12], card).rotation.y = r() * 6.3
  }
}
