// The altar room's own furniture (world/kowloon/buildings/mei-building/rooms/altar-room). Each takes the place of
// a simpler drawn prop, with its back on z 0 and its height above the floor built in.
import type * as T from 'three'
import { banners, lantern, sideScroll } from './hangings'
import { shrine } from './shrine'
import { offeringTable } from './table'

// Each copy takes the next set of sayings and offerings, so no two hangings or tables match.
let hung = 0, laid = 0, strips = 0
export const altarProps: Record<string, () => T.Object3D> = {
  hallshrine: shrine,
  hallbanners: () => banners(hung++),
  hallscroll: () => sideScroll(strips++),
  hallofferings: () => offeringTable(laid++),
  halllantern: lantern,
}
