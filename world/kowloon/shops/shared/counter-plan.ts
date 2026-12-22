import type { Group, Material } from 'three'

// Metres in the shop frame. The door is at the origin and +z points inside.
export const shopEntry = { halfWidth: 1.265, counterStart: .56, aisle: .76, back: 3.28 }
export type CounterKit = { g: Group, wood: Material, brass: string, r: () => number }
export type CounterShop = {
  id: string, tag: string, coolLight: boolean, seed: number, fit: (kit: CounterKit) => void
}
export type Tenant = { id: string, name: string, sign: number, right: number }
