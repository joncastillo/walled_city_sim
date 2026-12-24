import * as T from 'three'
import { broom, type BroomKind } from '../../../../components/household/broom'
import { aged } from '../../../../materials/oxidation'
import cardUrl from './prints/broom-price.webp'
import { tag } from '../../../../engine/tag'

// Brooms for sale stand head up in a drum inside the window, out of the rain.
export function broomRack(g: T.Group) {
  const rack = new T.Group(), tin = aged('#7d8480') as T.MeshStandardMaterial
  rack.position.set(1.43, .012, 2.2)
  g.add(tag(rack, 'shop-brooms'))
  const wall = [[0, .012], [.125, .012], [.142, .4], [.149, .404], [.142, .408], [.134, .4], [.118, .02], [0, .02]]
  rack.add(new T.Mesh(new T.LatheGeometry(wall.map(([x, y]) => new T.Vector2(x, y)), 28), tin))
  const stock: [BroomKind, number, number, number][] = [['plastic', -.09, .1, .4], ['grass', .02, -.1, 1.2], ['twig', .09, .07, -.5]]
  for (const [i, [kind, leanX, leanZ, yaw]] of stock.entries()) {
    const stand = new T.Group(), one = broom(31 + i * 17, kind)
    one.position.y = 1.44
    one.rotation.set(Math.PI, yaw, 0)
    stand.add(one)
    stand.position.y = .02
    stand.rotation.set(leanX, 0, leanZ)
    rack.add(stand)
  }
  // A torn carton card brushed with the price; a painted picture, clear outside its ragged edge.
  const map = new T.TextureLoader().load(cardUrl)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const card = new T.Mesh(new T.PlaneGeometry(.2, .13), new T.MeshLambertMaterial({ map, alphaTest: .5 }))
  //<broom-price
  // Tied to the drum with twine; a little of its own colour so it reads in the dim corner.
  const face = card.material as T.MeshLambertMaterial
  face.emissive.set('#ffffff'); face.emissiveMap = face.map; face.emissiveIntensity = .08
  face.color.set('#d6c29c')
  const twine = new T.Mesh(new T.TorusGeometry(.1465, .0032, 6, 40), new T.MeshLambertMaterial({ color: '#c9ab72' }))
  twine.rotation.x = Math.PI / 2
  twine.position.y = .292
  rack.add(tag(twine, 'shop-broom-price'))
  for (const s of [-1, 1]) {
    const knot = new T.Mesh(new T.TorusGeometry(.006, .0018, 6, 12), twine.material)
    knot.position.set(.02 + s * .084, .292, -.152)
    rack.add(tag(knot, 'shop-broom-price'))
  }
  //broom-price>
  // Front and bare back lean the same way, so neither cuts through the other.
  card.position.set(.02, .24, -.152)
  card.rotation.set(.04, Math.PI, .03)
  rack.add(tag(card, 'shop-broom-price'))
  const backing = new T.Mesh(card.geometry, new T.MeshLambertMaterial({ color: '#8d7450', map, alphaTest: .5 }))
  backing.position.set(.02, .24, -.1505)
  backing.rotation.set(.04, 0, -.03)
  backing.scale.x = -1
  rack.add(tag(backing, 'shop-broom-price'))
  for (const s of [-1, 1]) {
    const string = new T.Mesh(new T.CylinderGeometry(.0016, .0016, .044, 5), twine.material)
    string.position.set(.02 + s * .084, .29, -.151)
    rack.add(tag(string, 'shop-broom-price'))
  }
}
