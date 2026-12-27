import { hungTube } from '../../../../components/household/hung-tube'
import { sections } from '../shared/said'
import * as T from 'three'
import { box, glow, light } from '../../../../../engine/objects'
import { telephone, dispenser } from './counter'
import { dialScale, panelCounter, stockedShelves } from './fittings'
import { sundriesFront } from './front'
import { awning } from './awning'
import { signBoard } from './sign-board'
import { paintedMap } from '../../../../materials/painted'
import { shop, shopCounter, street } from '../shared/south-plan'

export function sundries(g: T.Group, scene: T.Scene, wall: T.Material, floor: T.Material) {
  const face = street.south
  const center = (shop.west + shop.east) / 2
  const depth = shop.back - face
  const width = shop.east - shop.west
  const said = sections(g)
  const frame = '#574036'
  const front = (a: number, b: number, base: number, height: number) =>
    box(g, [(a + b) / 2, base + height / 2, face + 0.11], [b - a, height, 0.22], wall)
  front(shop.west, shop.doorLeft, 0, 2.3)
  front(shop.doorRight, shop.east, 0, 2.3)
  front(shop.west, shop.east, 2.3, 0.8)
  for (const x of [shop.doorLeft + 0.023, shop.doorRight - 0.023]) {
    box(g, [x, 1.15, face + 0.109], [0.046, 2.3, 0.2], frame)
  }
  for (const x of [shop.west - 0.08, shop.east + 0.08])
    box(g, [x, 1.55, face + (depth + 0.23) / 2], [0.16, 3.1, depth - 0.23], wall)
  box(g, [center, 1.55, shop.back + 0.08], [width + 0.32, 3.1, 0.16], wall)
  box(g, [center, -0.04, face + depth / 2], [width, 0.08, depth], floor)
  box(g, [center, 3.16, face + depth / 2], [width, 0.12, depth], wall)

  sundriesFront(g, shop.west, shop.doorLeft, shop.doorRight, shop.east, face)
  said('shop-sundries')
  // Cream brush characters (\u96dc\u8ca8, sundries) painted on a green board.
  const sign = new T.Mesh(new T.PlaneGeometry(1.67, .27), new T.MeshLambertMaterial({ map: paintedMap('zahuosign', 'color'), side: T.DoubleSide }))
  sign.position.set(center, 2.615, face - 0.024) // Between the awning and the balcony bar above.
  sign.rotation.y = Math.PI
  g.add(sign)
  signBoard(g, center, 2.615, face, 1.67, .27)
  said('shop-zahuo-sign')
  awning(g, center, face)
  said('shop-sundries-awning')
  const counterX = (shopCounter.west + shopCounter.east) / 2
  const counterZ = (shopCounter.north + shopCounter.south) / 2
  const counterWidth = shopCounter.east - shopCounter.west
  const counterDepth = shopCounter.south - shopCounter.north
  const counter = panelCounter(counterWidth, counterDepth)
  counter.position.set(counterX, 0, counterZ)
  g.add(counter)

  said('shop-sundries-counter')
  const scale = dialScale()
  scale.position.set(counterX - 0.03, .97, counterZ + 0.35)
  scale.rotation.y = .3
  g.add(scale)
  said('shop-sundries-scale')
  telephone(g, counterX - .146, .97, counterZ - .09)
  said('shop-telephone')
  dispenser(g, counterX + .055, .97, counterZ - .59)
  said('shop-gumball')
  stockedShelves(g, center, shop.back)
  said('shop-sundries-shelves')
  const tube = hungTube(1.24, 1.7, .36)
  tube.position.set(center, 2.76, face + 1.31)
  tube.rotation.y = Math.PI / 2
  g.add(tube)
  said('shop-tube-light')
  light(scene, [center, 2.36, face + 1.31], '#ffe0aa', 4, 3.8)
}
