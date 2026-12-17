import { storage } from './storage'
import { wallFan } from '../../../../../components/household/wall-fan'
import * as T from 'three'
import { box, random, rod } from '../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/canvas-map'

function bedding(g: T.Group, y: number) {
  const r = random(71)
  const map = canvasMap(256, 512, c => {
    c.fillStyle = '#b9a783'
    c.fillRect(0, 0, 256, 512)
    c.fillStyle = '#526664'
    c.fillRect(0, 95, 256, 417)
    c.fillStyle = '#756052'
    c.fillRect(0, 89, 256, 10)
    c.fillStyle = '#8f9b86'
    for (const row of [121, 130, 272]) c.fillRect(0, row, 256, 4)
    for (let i = 0; i < 12000; i++) {
      c.fillStyle = i % 2 ? '#f4dfb533' : '#30292229'
      c.fillRect(r() * 256, r() * 512, 1, 2 + r() * 4)
    }
  })
  const cover = new T.PlaneGeometry(1, 1, 32, 48)
  const p = cover.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i)
    const v = 0.5 - p.getY(i)
    const head = -5.09 + 0.075 * u + 0.025 * Math.sin(u * 11)
    const crease = Math.sin(19 * u + 8 * v + 1.3 * Math.sin(6 * v)) +
      0.42 * Math.cos(23 * v - 13 * u)
    const tuck = Math.max(0, (v - 0.86) / 0.14)
    const side = Math.max(0, (u - 0.47) / 0.03)
    const fold = 0.048 * Math.exp(-(((v - 0.18 + 0.034 * Math.sin(u * 7)) / 0.034) ** 2))
    const compression = 0.02 * Math.exp(-(((v - 0.72) / 0.14) ** 2))
    const hem = tuck * (0.015 * Math.sin(15 * u) + 0.008 * Math.cos(29 * u))
    p.setXYZ(i, -10.145 + 0.92 * u + 0.008 * Math.sin(39 * v + 6 * u),
      y + 0.526 + 0.012 * crease + fold - compression + hem - Math.max(0.19 * tuck, 0.14 * side),
      head + (-3.606 - head) * Math.sin(Math.min(1, v / 0.86) * Math.PI / 2) +
      0.009 * tuck * crease)
  }
  cover.computeVertexNormals()
  g.add(new T.Mesh(cover, new T.MeshStandardMaterial({ map, roughness: 0.97, side: T.DoubleSide })))
  const throwMap = canvasMap(128, 128, c => {
    const scraps = [
      [0, 0, 51, 38, '#b7936f'], [51, 0, 77, 38, '#8e584e'],
      [0, 38, 29, 44, '#a16e55'], [29, 38, 61, 44, '#c3a77e'],
      [90, 38, 38, 44, '#626f66'], [0, 82, 67, 46, '#727b6b'],
      [67, 82, 61, 46, '#a36d56'],
    ] as const
    for (const [x, row, w, h, color] of scraps) {
      c.fillStyle = color
      c.fillRect(x, row, w, h)
      const fade = c.createLinearGradient(x, row, x + w, row + h)
      fade.addColorStop(0, '#49332e44')
      fade.addColorStop(0.55, '#f5dcb233')
      fade.addColorStop(1, '#49332e33')
      c.fillStyle = fade
      c.fillRect(x, row, w, h)
      c.fillStyle = '#493a343c'
      c.fillRect(x, row, w, 2)
      c.fillRect(x, row, 2, h)
    }
    c.strokeStyle = '#e0c19a80'
    c.setLineDash([2, 1])
    for (const [x, row, w, h] of scraps) c.strokeRect(x + 3, row + 3, w - 6, h - 6)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = i % 2 ? '#f3d5a438' : '#36272836'
      c.fillRect(r() * 128, r() * 128, 1 + r() * 2, 1)
    }
  })
  const throwGeometry = new T.PlaneGeometry(1, 1, 24, 20)
  const cloth = throwGeometry.attributes.position
  for (let i = 0; i < cloth.count; i++) {
    const u = cloth.getX(i)
    const v = 0.5 - cloth.getY(i)
    const leadingEdge = -4.79 + 0.43 * u + 0.041 * Math.sin(11 * u)
    const hem = 0.018 * Math.sin(13 * u) + 0.009 * Math.cos(27 * u)
    const top = Math.min(1, v / 0.76)
    const bend = Math.max(0, (v - 0.76) / 0.24) * Math.PI / 2
    const ridge = 0.09 * Math.exp(-(((v - 0.15 - 0.16 * u) / 0.10) ** 2))
    const pleat = Math.sin(18 * u + 3 * v + 0.9 * Math.sin(7 * v))
    const footDrop = 0.142 + 0.087 * (u + 0.5) + hem
    const corner = Math.max(0, (u - 0.29) / 0.21) * top ** 3
    cloth.setXYZ(i, -10.145 + 0.904 * u + 0.005 * Math.sin(25 * v + 5 * u),
      y + 0.557 + ridge + (0.012 + 0.012 * top) * pleat -
        (footDrop + 0.032 * corner) * (1 - Math.cos(bend)),
      T.MathUtils.lerp(leadingEdge, -3.622, top) +
        (0.043 + 0.009 * pleat) * Math.sin(bend))
  }
  throwGeometry.computeVertexNormals()
  g.add(new T.Mesh(throwGeometry, new T.MeshStandardMaterial({
    map: throwMap, roughness: 1, side: T.DoubleSide,
  })))

  const pillow = new T.Mesh(new T.SphereGeometry(1, 24, 12),
    new T.MeshStandardMaterial({ color: '#d5c8a6', roughness: 1 }))
  pillow.scale.set(0.33, 0.075, 0.197)
  pillow.position.set(-10.15, y + 0.563, -5.26)
  pillow.rotation.y = 0.085
  g.add(pillow)
}

function windowShade(g: T.Group, y: number) {
  const r = random(48)
  const map = canvasMap(128, 192, c => {
    const dye = c.createLinearGradient(0, 0, 128, 192)
    dye.addColorStop(0, '#b09c77')
    dye.addColorStop(0.58, '#d4c5a2')
    dye.addColorStop(1, '#a6906d')
    c.fillStyle = dye
    c.fillRect(0, 0, 128, 192)
    c.fillStyle = '#77644e55'
    c.fillRect(3, 0, 2, 192)
    c.fillRect(123, 0, 2, 192)
    c.fillRect(0, 184, 128, 3)
    for (let i = 0; i < 1800; i++) {
      c.fillStyle = i % 2 ? '#fff0ca44' : '#66534036'
      c.fillRect(r() * 128, r() * 192, 1, 1 + r() * 3)
    }
  })
  const width = 0.69
  const drop = 0.81
  const shade = new T.PlaneGeometry(width, drop, 24, 16)
  const points = shade.attributes.position
  for (let i = 0; i < points.count; i++) {
    const u = points.getX(i) / width + 0.5
    const v = 0.5 - points.getY(i) / drop
    const fold = Math.sin(23 * u + 0.9 * Math.sin(v * 3 + u * 5))
    const hem = 0.055 * u + 0.016 * Math.sin(u * 13) + 0.006 * Math.sin(u * 31)
    points.setXYZ(i, -9.36 + u * width + v * (0.04 * u - 0.014 * Math.sin(v * 3)),
      y + 1.978 - drop * v + hem * v ** 3,
      -5.696 + 0.035 * Math.sin(v * Math.PI / 2) * fold + 0.025 * v * u ** 5)
  }
  shade.computeVertexNormals()
  g.add(new T.Mesh(shade, new T.MeshStandardMaterial({
    map, roughness: 1, side: T.DoubleSide, emissive: '#b39b70', emissiveIntensity: 0.13,
  })))
  rod(g, [-9.42, y + 1.978, -5.696], [-8.59, y + 1.978, -5.696], 0.008, '#574537', 8)
}

export function flatDetails(g: T.Group, y: number) {
  bedding(g, y)
  windowShade(g, y)
  const fan = wallFan()
  fan.position.set(-9.76, y + 1.64, -5.72)
  g.add(fan)
  storage(g, y)
  for (let i = 0; i < 3; i++)
    box(g, [-8.83 + i * 0.015, y + 0.768 + i * 0.004, -5.04], [0.29, 0.003, 0.21], '#d2c5a8').rotation.y = 0.08 + i * 0.08
  rod(g, [-8.91, y + 0.785, -5.02], [-8.72, y + 0.785, -4.96], 0.008, '#544432', 8)
}
