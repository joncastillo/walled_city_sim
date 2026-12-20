import type { Room } from '../module'

// About 17 m2 on the west side, its door on the landing and a window to the south lane.
export const sideHome: Room = {
  name: 'Side home', width: 3.3, depth: 5.08,
  door: { side: 'east', from: .35, to: 1.2 },
  windows: [
    { side: 'south', from: .95, to: 2.15, sill: .9, head: 2.15 },
    { side: 'south', from: 2.65, to: 3.0, sill: 1.7, head: 2.05 },
  ],
  // In the south-east corner, against the drain stack.
  toilet: { x: 2.35, z: 4.03, width: .95, depth: 1.05, door: { side: 'north', from: .1, to: .85 } },
}
