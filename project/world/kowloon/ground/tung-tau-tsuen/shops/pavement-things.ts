import * as T from 'three'
import { box, random } from '../../../../../../engine/objects'
import { paintedMap } from '../../../../../materials/painted'
import { coverRadius, pavementCover } from '../../../../../components/street/pavement-cover'

export function coverSites(curb: number) {
  return [[-22.4, .45], [-16.1, .7], [-7.8, .4], [1.6, .65], [13.2, .5]]
    .map(([x, fraction]) => ({ x, z: curb * fraction, size: coverRadius }))
}

// Iron covers let into the slabs, and what was dropped round them: newspaper, peel and a flattened carton.
export function pavementThings(g: T.Group, curb: number) {
  const r = random(611)
  const paper = new T.MeshStandardMaterial({ color: '#b9b3a0', roughness: 1, bumpMap: paintedMap('newsprint', 'color'), side: T.DoubleSide })
  const peel = new T.MeshStandardMaterial({ color: '#b8671c', roughness: .7 })
  const card = new T.MeshStandardMaterial({ color: '#8a6c46', roughness: 1 })
  const casting = pavementCover()
  for (const { x, z } of coverSites(curb)) {
    const cover = casting.clone()
    cover.position.set(x, 0, z)
    g.add(cover)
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
