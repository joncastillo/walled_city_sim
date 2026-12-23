import * as T from 'three'
import { broom, type BroomKind } from '../../../../components/household/broom'
import { aged } from '../../../../materials/oxidation'
import { canvasMap } from '../../../../materials/canvas-map'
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
  const card = new T.Mesh(new T.PlaneGeometry(.2, .13), new T.MeshLambertMaterial({ map: canvasMap(256, 166, c => {
    c.fillStyle = '#e8d9ac'
    c.fillRect(0, 0, 256, 166)
    c.fillStyle = '#a52a1c'
    c.textAlign = 'center'
    c.font = 'bold 74px "KaiTi",serif'
    c.fillText('\u{6383}\u{628a}', 128, 74)
    c.font = 'bold 58px Georgia,serif'
    c.fillText('$6', 128, 142)
  }) }))
  //<broom-price
  // Tied to the drum with twine; a little of its own colour so it reads in the dim corner.
  const face = card.material as T.MeshLambertMaterial
  face.emissive.set('#ffffff'); face.emissiveMap = face.map; face.emissiveIntensity = .22
  const twine = new T.Mesh(new T.TorusGeometry(.1465, .0032, 6, 40), new T.MeshLambertMaterial({ color: '#c9ab72' }))
  twine.rotation.x = Math.PI / 2
  twine.position.y = .292
  rack.add(tag(twine, 'shop-broom-price'))
  for (const s of [-1, 1]) {
    const knot = new T.Mesh(new T.TorusGeometry(.009, .0028, 6, 12), twine.material)
    knot.position.set(.02 + s * .072, .292, -.15)
    rack.add(tag(knot, 'shop-broom-price'))
  }
  //broom-price>
  card.position.set(.02, .24, -.146)
  card.rotation.set(-.04, Math.PI, 0)
  rack.add(tag(card, 'shop-broom-price'))
  // The card has thickness, and two strings run from its punched corners up to the twine round the drum.
  const backing = new T.Mesh(new T.BoxGeometry(.2, .13, .004), new T.MeshLambertMaterial({ color: '#b49c6c' }))
  backing.position.set(.02, .24, -.143)
  backing.rotation.x = .04
  rack.add(tag(backing, 'shop-broom-price'))
  for (const s of [-1, 1]) {
    const string = new T.Mesh(new T.CylinderGeometry(.0016, .0016, .044, 5), twine.material)
    string.position.set(.02 + s * .072, .29, -.147)
    rack.add(tag(string, 'shop-broom-price'))
  }
}
