import * as T from 'three'
import { canvasMap } from '../../../../../materials/canvas-map'
import { random } from '../../../../../../engine/objects'
import { bed, firstY } from './plan'
import { weave } from '../../../../../components/household/cloth'

function ticking() {
  const r = random(38)
  const map = canvasMap(512, 640, (c) => {
    c.fillStyle = '#9c4835'
    c.fillRect(0, 0, 512, 640)
    for (let x = 0; x < 512; x += 64) {
      c.fillStyle = '#eed6a1'
      c.fillRect(x + 12, 0, 14, 640)
      c.fillRect(x + 31, 0, 3, 640)
      c.fillStyle = '#303f47'
      c.fillRect(x + 39, 0, 6, 640)
    }
    for (let y = 0; y < 640; y += 64) {
      c.fillStyle = '#edd3a568'
      c.fillRect(0, y, 512, 13)
      c.fillStyle = '#34221f5e'
      c.fillRect(0, y + 16, 512, 4)
    }
    for (let i = 0; i < 45000; i++) {
      c.fillStyle = i % 2 ? '#fff6d435' : '#2b0c0627'
      c.fillRect(r() * 512, r() * 640, 1, 3)
    }
  })
  return weave(new T.MeshStandardMaterial({ map, roughness: 0.96, side: T.DoubleSide }), 1.14, 1.63)
}

export function bedding(g: T.Group) {
  const blanket = new T.PlaneGeometry(1.14, 1.63, 46, 64)
  const p = blanket.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = p.getY(i)
    const fold = Math.sin(24 * u + 3 * Math.sin(5 * v)) + 0.43 * Math.cos(36 * v + u * 4)
    const down = Math.max(0, u - 0.42, -v - 0.64)
    const edge = Math.min(1, down * 14)
    const ridge = 0.057 * Math.exp(-((v - 0.48 + u * 0.16) ** 2) / 0.012)
    const x = Math.min(0.445, u) + 0.022 * edge * fold
    const z = Math.max(-0.675, v) + 0.017 * fold
    p.setXYZ(i, x, z, 0.028 + 0.014 * fold + ridge - down)
  }
  blanket.computeVertexNormals()
  const cloth = new T.Mesh(blanket, ticking())
  cloth.rotation.x = -Math.PI / 2
  cloth.position.set((bed[0] + bed[1]) / 2, firstY + 0.5, -4.26)
  g.add(cloth)
  const pillow = new T.Mesh(new T.SphereGeometry(1, 24, 12),
    new T.MeshStandardMaterial({ color: '#d5c8a6', roughness: 1 }))
  pillow.scale.set(0.33, 0.075, 0.197)
  pillow.position.set(-10.15, firstY + 0.563, -5.26)
  pillow.rotation.y = 0.085
  g.add(pillow)
}
