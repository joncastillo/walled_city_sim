import * as T from 'three'
import { broom, type BroomKind } from '../../../../components/household/broom'
import { aged } from '../../../../materials/oxidation'
import cardUrl from './prints/broom-price.webp'
import { cartonCard } from '../../../../components/retail/carton-card'
import { wire } from '../../../../../engine/objects'
import { tag } from '../../../../../engine/tag'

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
  //<broom-price
  // A torn carton card brushed with the price, hung on two strings from twine tied round the drum.
  // The sign group turns to face the street; inside it +z points straight out from the drum's axis.
  const sign = new T.Group()
  sign.rotation.y = Math.PI - .14
  rack.add(tag(sign, 'shop-broom-price'))
  // Outer radius of the tapering drum wall at a given height.
  const radius = (y: number) => T.MathUtils.mapLinear(y, .012, .4, .125, .142)
  const { card, holes, thick } = cartonCard(cardUrl, .2, .13)
  // It rests against the tin, so it leans with the taper and hangs a touch crooked.
  card.position.set(0, .235, radius(.235) + thick / 2 + .0005)
  card.rotation.set(Math.atan(.017 / .388), 0, .035)
  card.updateMatrix()
  sign.add(card)

  const twine = new T.MeshLambertMaterial({ color: '#a98c58' })
  const loop = (y: number, tube: number, tipX: number, tipZ: number) => {
    const ring = new T.Mesh(new T.TorusGeometry(radius(y) + tube, tube, 5, 64), twine)
    ring.rotation.set(Math.PI / 2 + tipX, tipZ, 0)
    ring.position.y = y
    sign.add(ring)
  }
  // Two turns that have not stayed side by side.
  const tied = .328
  loop(tied, .0019, 0, 0)
  loop(tied + .003, .0017, .012, -.009)
  // The knot sits off to one side, its two ends hanging.
  const side = .95, out = radius(tied) + .004
  const knot: [number, number, number] = [Math.sin(side) * out, tied, Math.cos(side) * out]
  const lump = new T.Mesh(new T.TorusKnotGeometry(.0042, .0018, 32, 5), twine)
  lump.position.set(...knot)
  lump.rotation.y = side
  sign.add(lump)
  for (const [turn, drop] of [[-.04, .034], [.05, .024]])
    wire(sign, [knot, [Math.sin(side + turn) * out, tied - drop * .5, Math.cos(side + turn) * out],
      [Math.sin(side + turn * 1.6) * (out - .001), tied - drop, Math.cos(side + turn * 1.6) * (out - .001)]], .0012, twine)

  // Each string drops behind the board, comes through its hole and is knotted on the face.
  for (const [i, hole] of holes.entries()) {
    const back = hole.clone().add(new T.Vector3(0, 0, -thick / 2 - .0012)).applyMatrix4(card.matrix)
    const front = hole.clone().add(new T.Vector3(0, 0, thick / 2 + .0016)).applyMatrix4(card.matrix)
    const reach = radius(tied) + .002, from = new T.Vector3(back.x, tied, Math.sqrt(reach * reach - back.x * back.x))
    wire(sign, [from.toArray(), from.clone().lerp(back, .6).toArray(), back.toArray(), front.toArray()], .0013, twine)
    const stop = new T.Mesh(new T.TorusKnotGeometry(.0028, .0014, 32, 5), twine)
    stop.position.copy(front)
    sign.add(stop)
    wire(sign, [front.toArray(), [front.x + (i ? .004 : -.003), front.y - .008, front.z + .001],
      [front.x + (i ? .005 : -.007), front.y - (i ? .017 : .013), front.z]], .0011, twine)
  }
  //broom-price>
}
