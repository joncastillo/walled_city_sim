import type { Room } from '../module'

// About 3.3 x 3.5 m, on the corner: a window to the street and one to the south lane.
export const frontRoom: Room = {
  name: 'Front room', width: 3.325, depth: 3.48,
  door: { side: 'north', from: .25, to: 1.1 },
  windows: [
    { side: 'east', from: .9, to: 2.6, sill: .9, head: 2.15 },
    { side: 'south', from: 1.0, to: 2.4, sill: .9, head: 2.15 },
  ],
}
