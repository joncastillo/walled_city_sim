import type { Room } from '../module'

// About 11.5 m2 on the street corner: a window to the street and one to the south lane.
export const frontHome: Room = {
  name: 'Front home', width: 3.35, depth: 3.48,
  door: { side: 'north', from: .25, to: 1.1 },
  windows: [
    { side: 'east', from: .9, to: 2.6, sill: .9, head: 2.15 },
    { side: 'south', from: 1.2, to: 2.4, sill: .9, head: 2.15 },
    { side: 'south', from: .3, to: .65, sill: 1.7, head: 2.05 },
  ],
  // In the south-west corner, against the drain stack.
  toilet: { x: 0, z: 2.43, width: .95, depth: 1.05, door: { side: 'north', from: .1, to: .85 } },
}
