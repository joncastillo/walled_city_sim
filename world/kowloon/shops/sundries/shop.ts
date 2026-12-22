import { sections } from '../shared/said'
import { reclaimed } from '../../../../materials/reclaimed'
import * as T from 'three'
import { box, glow, light, random, rod } from '../../../../engine/objects'
import { telephone, dispenser } from './counter'
import { enamel } from '../../../../components/signs/enamel'
import { shop, shopCounter, street } from '../shared/south-plan'

function counterFinish() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  const r = random(204)
  const paint = ctx.createLinearGradient(0, 0, 0, 128)
  paint.addColorStop(0, '#695b40')
  paint.addColorStop(0.16, '#918061')
  paint.addColorStop(0.68, '#82704f')
  paint.addColorStop(1, '#514835')
  ctx.fillStyle = paint
  ctx.fillRect(0, 0, 256, 128)

  // About 7 mm per texel on the long face.
  for (let i = 0; i < 350; i++) {
    ctx.fillStyle = i % 2 ? '#38291b18' : '#e1bd891a'
    ctx.fillRect(r() * 256, r() * 128, 2 + r() * 23, 1)
  }
  for (let i = 0; i < 65; i++) {
    const x = r() * 256
    const y = i < 40 ? r() * 14 : 105 + r() * 23
    const length = 1 + r() * 12
    ctx.fillStyle = i % 3 ? '#b49970' : '#4c3827'
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + length * 0.32, y - r() * 3)
    ctx.lineTo(x + length, y - 1)
    ctx.lineTo(x + length * 0.7, y + r() * 4)
    ctx.closePath()
    ctx.fill()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshLambertMaterial({ map })
}

export function sundries(g: T.Group, scene: T.Scene, wall: T.Material, floor: T.Material) {
  const face = street.south
  const center = (shop.west + shop.east) / 2
  const depth = shop.back - face
  const width = shop.east - shop.west
  const said = sections(g)
  const frame = '#574036'
  const wood = reclaimed(3)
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

  said('shop-sundries')
  const sign = enamel('\u96dc\u8ca8', 1.67, 0.4, '#d4c398', '#773923')
  sign.position.set(center, 2.68, face - 0.024)
  sign.rotation.y = Math.PI
  g.add(sign)
  said('shop-zahuo-sign')
  for (let i = 0; i < 12; i++) {
    const hood = box(g, [center - 1.04 + i * 0.189, 2.48, face - 0.35], [0.187, 0.045, 0.75],
      i % 3 ? '#526758' : '#475e50')
    hood.rotation.x = 0.15
  }

  said('shop-sundries-awning')
  const counterX = (shopCounter.west + shopCounter.east) / 2
  const counterZ = (shopCounter.north + shopCounter.south) / 2
  const counterWidth = shopCounter.east - shopCounter.west
  const counterDepth = shopCounter.south - shopCounter.north
  box(g, [counterX, 0.055, counterZ], [counterWidth - 0.19, 0.11, counterDepth - 0.18], '#41372b')
  box(g, [counterX, 0.5025, counterZ], [counterWidth - 0.06, 0.785, counterDepth - 0.06], counterFinish())
  box(g, [counterX, 0.9325, counterZ], [counterWidth, 0.075, counterDepth], '#a58760')
  said('shop-sundries-counter')
  box(g, [counterX - 0.03, 1.03, counterZ + 0.35], [0.25, 0.12, 0.31], '#4c554e')
  rod(g, [counterX - 0.03, 1.09, counterZ + 0.35], [counterX - 0.03, 1.23, counterZ + 0.35],
    0.031, '#4c554e')
  rod(g, [counterX - 0.03, 1.23, counterZ + 0.35], [counterX - 0.03, 1.256, counterZ + 0.35],
    0.13, '#a8a189', 16)

  said('shop-sundries-scale')
  telephone(g, counterX - .146, .97, counterZ - .09)
  said('shop-telephone')
  dispenser(g, counterX + .055, .97, counterZ - .59)
  said('shop-gumball')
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
  said('shop-sundries-shelves')
  box(g, [center, 2.72, face + 1.31], [1.24, 0.04, 0.1], glow('#f4e5bb', 2.2))
  for (const dx of [-.5, .5]) box(g, [center + dx, 2.92, face + 1.31], [.012, .36, .012], '#2b2c29')
  said('shop-tube-light')
  light(scene, [center, 2.36, face + 1.31], '#ffe0aa', 4, 3.8)
}
