import type { Room } from '../module'

// The shop takes the whole ground floor behind the stair, open to the street. A second shop is assumed to have its
// own back entrance elsewhere; nothing is built for it.
export const shopRoom: Room = { name: 'Shop', width: 6.75, depth: 5.08, open: 'east', windows: [] }
