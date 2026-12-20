import type { Room } from '../module'

// The corridor on every upper floor, from the stair door west. A window at its street end.
export const corridor: Room = {
  name: 'Corridor', width: 6.75, depth: 1.5,
  windows: [{ side: 'east', from: .35, to: 1.15, sill: .9, head: 2.15 }],
}
