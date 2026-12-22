import type * as T from 'three'
import { hangingLaundry } from '../../../../../../../components/household/clothesline/laundry'
import { floorY } from '../../../plan'

export function linen(group: T.Object3D, kind: string, seed: number) {
  hangingLaundry(group, kind, seed, group.position.y < floorY(2))
}
