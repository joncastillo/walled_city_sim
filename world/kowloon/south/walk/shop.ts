import * as T from 'three'
import { box, glow, light, random, rod } from '../../../../engine/objects'
import { enamel } from '../../../../components/signs/enamel'
import { shop, shopCounter, street } from './plan'

export function sundries(g: T.Group, scene: T.Scene, wall: T.Material, floor: T.Material) {
  const face = street.south
  const center = (shop.west + shop.east) / 2
  const depth = shop.back - face
  const width = shop.east - shop.west
  const frame = '#574036'
  const wood = '#795538'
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

  const sign = enamel('\u96dc\u8ca8', 1.67, 0.4, '#d4c398', '#773923')
  sign.position.set(center, 2.68, face - 0.024)
  sign.rotation.y = Math.PI
  g.add(sign)
  for (let i = 0; i < 12; i++) {
    const hood = box(g, [center - 1.04 + i * 0.189, 2.48, face - 0.35], [0.187, 0.045, 0.75],
      i % 3 ? '#526758' : '#475e50')
    hood.rotation.x = 0.15
  }

  const counterX = (shopCounter.west + shopCounter.east) / 2
  const counterZ = (shopCounter.north + shopCounter.south) / 2
  const counterWidth = shopCounter.east - shopCounter.west
  const counterDepth = shopCounter.south - shopCounter.north
  box(g, [counterX, 0.46, counterZ], [counterWidth - 0.06, 0.92, counterDepth - 0.06], wood)
  box(g, [counterX, 0.945, counterZ], [counterWidth, 0.05, counterDepth], '#a28a62')
  box(g, [counterX - 0.03, 1.03, counterZ + 0.35], [0.25, 0.12, 0.31], '#4c554e')
  rod(g, [counterX - 0.03, 1.09, counterZ + 0.35], [counterX - 0.03, 1.23, counterZ + 0.35],
    0.031, '#4c554e')
  rod(g, [counterX - 0.03, 1.23, counterZ + 0.35], [counterX - 0.03, 1.256, counterZ + 0.35],
    0.13, '#a8a189', 16)

  const r = random(73)
  for (const y of [0.76, 1.12, 1.56, 2.01]) {
    box(g, [center, y, shop.back - 0.13], [2.9, 0.045, 0.26], wood)
    for (let i = 0; i < 10; i++) {
      if (r() < 0.22) continue
      const x = center - 1.27 + i * 0.28 + r() * 0.08
      const h = 0.08 + r() * 0.18
      const color = ['#ad7f49', '#809175', '#cbb789', '#8e5540'][Math.floor(r() * 4)]
      if (r() < 0.65) {
        box(g, [x, y + 0.024 + h / 2, shop.back - 0.15], [0.11 + r() * 0.11, h, 0.14], color)
      } else {
        const z = shop.back - 0.14
        rod(g, [x, y + 0.024, z], [x, y + 0.024 + h, z], 0.067, color)
        rod(g, [x, y + 0.024 + h, z], [x, y + 0.034 + h, z], 0.071, '#857046')
      }
    }
  }
  box(g, [center, 2.72, face + 1.31], [1.24, 0.04, 0.1], glow('#f4e5bb', 2.2))
  light(scene, [center, 2.36, face + 1.31], '#ffe0aa', 4, 3.8)
}
