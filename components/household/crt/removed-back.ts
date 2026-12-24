import * as T from 'three'
import picture from './danger-label.webp'
import { box, rod } from '../../../engine/objects'
import { sceneImage } from '../../../engine/scene-image'
import { hold } from '../../../materials/painted'
import { shell } from './case'

let label: T.MeshStandardMaterial | undefined
function warning() {
  if (label) return label
  const map = new T.Texture()
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  hold(sceneImage(picture).then(image => { map.image = image; map.needsUpdate = true }))
  return label = new T.MeshStandardMaterial({ map, roughness: .7 })
}

// The fibreboard back of a set, taken off and laid outer face up: vent slots, a neck cover and the maker's warning.
// Origin on the surface it lies on, its top edge toward -Z. About .44 x .34 m.
export function removedBack() {
  const g = new T.Group()
  const fibre = new T.MeshStandardMaterial({ color: '#7a5636', roughness: .85 })
  const slot = '#130d08'
  shell(g, [0, .0055, 0], [.44, .009, .32], .003, fibre)
  for (let i = 0; i < 13; i++) {
    const x = -.18 + i * .03
    box(g, [x, .0102, -.095], [.009, .0008, .085], slot)
    // The punched lip catches the light along one side of each slot.
    box(g, [x + .0058, .0106, -.095], [.0022, .0014, .085], fibre)
  }
  // Moulded cover over the neck of the tube.
  shell(g, [-.09, .024, .045], [.11, .03, .1], .012, fibre)
  for (let i = 0; i < 4; i++) box(g, [-.12 + i * .02, .0393, .045], [.008, .0008, .06], slot)
  const sheet = new T.Mesh(new T.PlaneGeometry(.15, .0586).rotateX(-Math.PI / 2), warning())
  sheet.position.set(.09, .0104, .055)
  sheet.rotation.y = .04
  g.add(sheet)
  // Screw holes, and the mains lead still clamped through the bottom edge.
  for (const x of [-.205, .205]) for (const z of [-.145, .145]) rod(g, [x, .009, z], [x, .0103, z], .0065, slot, 10)
  box(g, [.11, .0125, .148], [.04, .007, .022], '#1d1b18')
  return g
}
