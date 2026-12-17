import { bedding } from './bedding'
import { wallFan } from '../../../../../components/household/wall-fan'
import * as T from 'three'
import { box, rod } from '../../../../../engine/objects'

export function flatDetails(g: T.Group, y: number) {
  bedding(g)
  const fan = wallFan()
  fan.position.set(-9.76, y + 1.64, -5.72)
  g.add(fan)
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
