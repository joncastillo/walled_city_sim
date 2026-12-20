import type { Room } from '../module'

// The short landing from the stair door to the two homes. A window at its street end.
export const landing: Room = {
  name: 'Landing', width: 3.35, depth: 1.5,
  windows: [{ side: 'east', from: .35, to: 1.15, sill: .9, head: 2.15 }],
}
