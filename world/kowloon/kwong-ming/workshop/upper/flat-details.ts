import * as T from 'three'
import { box, rod } from '../../../../../engine/objects'

export function flatDetails(g: T.Group, y: number) {
  // A softly uneven blanket and pillow sit on the existing mattress.
  const blanket = new T.PlaneGeometry(0.83, 1.25, 16, 24)
  const p = blanket.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getY(i)
    p.setZ(i, 0.022 * Math.sin(z * 12 + x * 7) + 0.045 * Math.exp(-((z + 0.34) ** 2) / 0.018))
  }
  blanket.computeVertexNormals()
  const cloth = new T.Mesh(blanket, new T.MeshStandardMaterial({ color: '#aa6d50', roughness: 1, side: T.DoubleSide }))
  cloth.rotation.x = -Math.PI / 2
  cloth.rotation.z = 0.035
  cloth.position.set(-10.14, y + 0.535, -4.26)
  g.add(cloth)
  const pillow = new T.Mesh(new T.SphereGeometry(1, 16, 10), new T.MeshStandardMaterial({ color: '#d5c8a6', roughness: 1 }))
  pillow.scale.set(0.3, 0.065, 0.17)
  pillow.position.set(-10.15, y + 0.555, -5.25)
  g.add(pillow)
  for (const [x, z, color] of [[-8.25, -4.28, '#9e835e'], [-8.18, -3.99, '#b5aa8e'], [-8.22, -3.8, '#6d7d76']] as const) {
    const bundle = new T.Mesh(new T.SphereGeometry(1, 12, 8), new T.MeshStandardMaterial({ color, roughness: 1 }))
    bundle.scale.set(0.12, 0.08, 0.14)
    bundle.position.set(x, y + 1.83, z)
    g.add(bundle)
  }
  for (const [z, color] of [[-4.9, '#aa8e78'], [-4.57, '#b6aa83']] as const) {
    rod(g, [-10.62, y + 1.65, z], [-10.62, y + 1.48, z], 0.009, '#655343')
    const bag = new T.Mesh(new T.SphereGeometry(1, 12, 8), new T.MeshStandardMaterial({ color, roughness: 0.85 }))
    bag.scale.set(0.065, 0.14, 0.11)
    bag.position.set(-10.59, y + 1.35, z)
    g.add(bag)
  }
  for (let i = 0; i < 3; i++)
    box(g, [-8.83 + i * 0.015, y + 0.768 + i * 0.004, -5.04], [0.29, 0.003, 0.21], '#d2c5a8').rotation.y = 0.08 + i * 0.08
  rod(g, [-8.91, y + 0.785, -5.02], [-8.72, y + 0.785, -4.96], 0.008, '#544432', 8)
}
