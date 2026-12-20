import type { Room } from '../module'

// About 2.3 x 2 m behind the stair, with a high window to the light well.
export const smallRoom: Room = {
  name: 'Small room', width: 2.28, depth: 2,
  door: { side: 'south', from: .7, to: 1.55 },
  windows: [{ side: 'north', from: .6, to: 1.7, sill: 1.2, head: 2.1 }],
}
