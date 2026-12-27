import type * as T from 'three'
import { loadWingProps } from '../../../../components/household/wing-props'
import { wingOn } from './build'
import { applyWingLight, loadWingLight } from './lighting'
import { inWing, lot, stair } from './plan'
import { wingPlace, wingRoute, wingElevation, wingCeiling } from './walk'
import { inWell, registerWell } from './lightwell'
import { registerWing } from './visibility'
import { wingLamps } from './lamps'
import { wingStoreys } from './storeys'

export const kwongWing = {
  lot,
  build(parent: T.Group) {
    const root = wingOn(parent)
    applyWingLight(root)
    return root
  },
  storeys: wingStoreys,
  register(scene: T.Scene) {
    registerWell(scene)
    registerWing(scene)
  },
  load: [loadWingLight, loadWingProps],
  lamp: wingLamps,
  contains: inWing,
  open: wingRoute,
  outside: inWell,
  elevation: wingElevation,
  ceiling: wingCeiling,
  climbing: (x: number, z: number) => inWing(x,z) && x > stair.landing && x < stair.turn && z > stair.inner,
  place(x: number, z: number, y: number) {
    if (y < .5 && inWell(x,z,0) && z > lot.south) return 'Lightwell'
    if (inWing(x,z) && x < lot.east) return wingPlace(x,z,y)
  },
}
