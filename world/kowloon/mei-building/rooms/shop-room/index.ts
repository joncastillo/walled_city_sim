import type { Room } from '../module'

// The shop has the street half of the ground floor, behind the stair. The other half is sealed off: a shop is assumed
// there with its own back entrance.
export const shopRoom: Room = { name: 'Shop', width: 3.35, depth: 5.08, open: 'east', windows: [] }
