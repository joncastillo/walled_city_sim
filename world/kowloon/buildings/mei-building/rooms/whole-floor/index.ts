import type { Room } from '../module'

// Everything south of the stair, for a business that takes the floor: windows to the street and the lane.
export const wholeFloor: Room = {
  name: 'Whole floor', width: 6.75, depth: 5.08,
  windows: [
    { side: 'east', from: .35, to: 1.15, sill: .9, head: 2.15 },
    { side: 'east', from: 2.5, to: 4.2, sill: .9, head: 2.15 },
    { side: 'south', from: .85, to: 2.05, sill: .9, head: 2.15 },
    { side: 'south', from: 4.6, to: 5.8, sill: .9, head: 2.15 },
  ],
}
