import * as T from 'three'
import picture from './danger-label.webp'
import { box, rod, wire } from '../../../../engine/objects'
import { fibreboard } from './fibreboard'
import { sceneImage } from '../../../../engine/scene-image'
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
  const fibre = fibreboard()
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
  // The lead lies looped back over the board, ending in its two-pin plug.
  wire(g, [[.11, .0135, .15], [.165, .0138, .142], [.19, .0138, .09], [.18, .0138, .025], [.12, .0138, .002], [.055, .0138, .008]], .0034, '#1b1917')
  box(g, [.04, .017, .009], [.03, .014, .022], '#24201b')
  for (const z of [.003, .015]) rod(g, [.025, .017, z], [.01, .017, z], .0021, new T.MeshStandardMaterial({ color: '#a8843c', roughness: .35, metalness: .85 }), 8)
  return g
}
