import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod } from '../../../../engine/objects'
import { shopPicture } from './picture'

// A square tea caddy of litho-printed tinplate: the label on all four faces, double seams top and
// bottom, a domed shoulder and a round slip lid rubbed bright where fingers pull it. Origin at its foot.
export function longjingTin() {
  const g = new T.Group()
  const tin = new T.MeshStandardMaterial({ color: '#ad9655', roughness: .34, metalness: .6, envMapIntensity: 1, emissive: '#1c170a' })
  const bare = new T.MeshStandardMaterial({ color: '#b9b4a2', roughness: .28, metalness: .8, envMapIntensity: .8 })
  const paint = new T.MeshStandardMaterial({ color: '#254a31', roughness: .42, metalness: .3 })
  const body = new T.Mesh(new RoundedBoxGeometry(.14, .2, .14, 2, .008), paint)
  body.position.y = .102
  g.add(body)
  const label = shopPicture('longjing-tin', .1, { roughness: .38, metalness: .15 })
  for (let side = 0; side < 4; side++) {
    const face = new T.Mesh(new T.PlaneGeometry(.122, .181), label), a = side * Math.PI / 2
    face.position.set(Math.sin(a) * .0704, .102, Math.cos(a) * .0704)
    face.rotation.y = a
    g.add(face)
  }
  for (const y of [.005, .199]) for (const s of [-1, 1]) {
    box(g, [0, y, s * .0696], [.142, .007, .005], tin)
    box(g, [s * .0696, y, 0], [.005, .007, .142], tin)
  }
  // Shoulder, neck and lid.
  box(g, [0, .204, 0], [.128, .006, .128], tin)
  rod(g, [0, .207, 0], [0, .214, 0], .046, bare, 32)
  const profile = [[.052, 0], [.0535, .003], [.052, .006], [.052, .024], [.049, .029], [.03, .032], [0, .033]]
  const lid = new T.Mesh(new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 36), tin)
  lid.position.y = .213
  g.add(lid)
  const ring = new T.Mesh(new T.TorusGeometry(.0515, .0016, 6, 36), bare)
  ring.position.y = .238
  ring.rotation.x = Math.PI / 2
  g.add(ring)
  return g
}
