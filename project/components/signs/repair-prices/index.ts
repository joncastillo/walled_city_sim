import * as T from 'three'
import picture from './prices.webp'
import { box, rod, wire } from '../../../../engine/objects'
import { sceneImage } from '../../../../engine/scene-image'
import { hold } from '../../../materials/painted'
import { reclaimed } from '../../../materials/reclaimed'

// A repairer's price card in a slip of timber frame, hung by string from a nail. Faces +Z, its middle at the
// origin and the wall at z = 0. .3 x .45 m.
let card: T.MeshStandardMaterial | undefined
function printed() {
  if (card) return card
  const map = new T.Texture()
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  hold(sceneImage(picture).then(image => { map.image = image; map.needsUpdate = true }))
  return card = new T.MeshStandardMaterial({ map, roughness: .75, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .07 })
}

export function repairPrices() {
  const g = new T.Group(), wood = reclaimed(3)
  const face = new T.Mesh(new T.PlaneGeometry(.3, .45), printed())
  face.position.z = .012
  g.add(face)
  box(g, [0, 0, .006], [.3, .45, .008], '#8a7b58')
  for (const s of [-1, 1]) {
    box(g, [s * .157, 0, .012], [.016, .482, .02], wood)
    box(g, [0, s * .233, .012], [.3, .016, .02], wood)
    wire(g, [[s * .11, .236, .014], [0, .31, .008]], .0016, '#6a5c44')
  }
  rod(g, [0, .31, 0], [0, .31, .022], .0045, '#4a2c1c', 8)
  return g
}
