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
    const panels = [
      [0, 29, '#a87559'], [29, 46, '#c0a27a'], [46, 83, '#94604e'],
      [83, 110, '#777c71'], [110, 128, '#a4775f'],
    ] as const
    for (const [start, end, color] of panels) {
      c.fillStyle = color
      c.fillRect(0, start, 128, end - start)
      c.fillStyle = '#493a343c'
      c.fillRect(0, end - 2, 128, 2)
    }
    c.fillStyle = '#bc9874'
    c.fillRect(79, 49, 36, 27)
    c.strokeStyle = '#62483a'
    c.setLineDash([2, 2])
    c.strokeRect(81, 51, 32, 23)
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
    const leadingEdge = -4.61 + 0.36 * u + 0.032 * Math.sin(11 * u)
    const hem = 0.018 * Math.sin(13 * u) + 0.009 * Math.cos(27 * u)
    const top = Math.min(1, v / 0.76)
    const bend = Math.max(0, (v - 0.76) / 0.24) * Math.PI / 2
    const ridge = 0.066 * Math.exp(-(((v - 0.11 - 0.09 * u) / 0.085) ** 2))
    const pleat = Math.sin(18 * u + 3 * v + 0.9 * Math.sin(7 * v))
    cloth.setXYZ(i, -10.145 + 0.904 * u + 0.005 * Math.sin(25 * v + 5 * u),
      y + 0.557 + ridge + (0.012 + 0.012 * top) * pleat -
        (0.175 + 0.04 * u + hem) * (1 - Math.cos(bend)),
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

export function flatDetails(g: T.Group, y: number) {
  bedding(g, y)
  const fan = wallFan()
  fan.position.set(-9.76, y + 1.64, -5.72)
  g.add(fan)
  storage(g, y)
  for (let i = 0; i < 3; i++)
    box(g, [-8.83 + i * 0.015, y + 0.768 + i * 0.004, -5.04], [0.29, 0.003, 0.21], '#d2c5a8').rotation.y = 0.08 + i * 0.08
  rod(g, [-8.91, y + 0.785, -5.02], [-8.72, y + 0.785, -4.96], 0.008, '#544432', 8)
}
