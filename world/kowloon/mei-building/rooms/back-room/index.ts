import type { Room } from '../module'

// About 3.3 x 3.5 m with a window to the south lane.
export const backRoom: Room = {
  name: 'Back room', width: 3.325, depth: 3.48,
  door: { side: 'north', from: 2.2, to: 3.05 },
  windows: [{ side: 'south', from: .95, to: 2.35, sill: .9, head: 2.15 }],
}
