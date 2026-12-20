import type { Room } from '../module'

// The 2.3 x 2 m corner behind the stair, with a high window to the light well. It is a room of the side home, the place for a ladder, or the attic of the home below.
export const alcove: Room = {
  name: 'Alcove', width: 2.28, depth: 2,
  door: { side: 'south', from: .7, to: 1.55 },
  windows: [{ side: 'north', from: .9, to: 1.9, sill: 1.2, head: 2.1 }],
}
