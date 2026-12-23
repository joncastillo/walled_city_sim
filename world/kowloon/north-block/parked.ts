import * as T from 'three'
import { tag } from '../../../engine/tag'
import { batch } from '../../../engine/objects'
import { boxLorry } from '../../../components/vehicles/box-lorry'
import { contactShadow } from '../../../components/vehicles/contact-shadow'
import { doubleDecker } from '../../../components/vehicles/double-decker'
import { minibus } from '../../../components/vehicles/minibus'

// Vehicles standing at the near kerb of Tung Tau Tsuen Road, nose west as left-hand traffic parks. Models and
// spots are inferred (U23, U24 show parked goods vehicles, not these). x is the middle; they stand on the asphalt.
type Block = { x: number, z: number, hw: number, hd: number }
export const roadTop = -.04

export function parkedVehicles(root: T.Group, blockers: Block[], low: boolean) {
  const park = (vehicle: T.Object3D, id: string, x: number, length: number, z = -3.75) => {
    vehicle.position.set(x, roadTop, z)
    vehicle.rotation.y = Math.PI
    root.add(tag(vehicle, id))
    blockers.push({ x, z, hw: length / 2, hd: 1.05 })
  }
  park(boxLorry(), 'ttt-box-lorry', -46, 6.1)
  park(minibus(), 'ttt-minibus', 32.5, 6.4)
  if (!low) {
    // The bus stands on its own tyres, 7 cm below its origin.
    const bus = doubleDecker()
    batch(bus, true)
    const shade = contactShadow(12.4, 3.6)
    shade.position.y = -.065
    bus.add(shade)
    park(bus, 'ttt-bus', 47, 10.4, -3.95)
    bus.position.y += .07
  }
}
