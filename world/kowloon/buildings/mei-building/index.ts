// Mei's building as one module. The game uses only what is exported here; see README.md.
import type * as T from 'three'
import { light } from '../../../../engine/objects'
import { meiBuilding } from './build'
import { floorY, inLot, lot, top, inner } from './plan'
import { buildingCeiling, buildingElevation, buildingPlace, buildingRoute, levelAt, onFlights } from './walk'

import { fitted, furniture, units } from './layout'
import { salon } from './rooms/salon'
import { stair } from './plan'
export { aerials } from './aerials'
import { lamps, lampGlass } from './lamps'
import { meiFloor, meiToilet } from './mei-finish'
import { toilets } from './plan'

// What the light bake (world/kowloon/mei-light) needs to know about Mei's home.
export const meiHome = {
  floor: meiFloor, floorY, inner, stairWest: stair.west, stairSouth: stair.south, toilet: toilets[meiToilet], lampGlass,
}

// Which of Mei's lamps lights the viewer, if the viewer is in her home.
function meiLampAt(pos: T.Vector3) {
  if (pos.x > stair.west - .1 || pos.x < inner.west) return
  const up = pos.y - floorY(meiFloor)
  // Eye height is about 1.5 m over the floor being stood on.
  if (up > 0 && up < 2.6) return pos.z > -2.1 ? lamps.room : undefined
  if (up >= 2.6 && up < 5) return lamps.attic
}

export const building = {
  units,
  // What the game is to draw in the rooms of each floor, and that floor's height.
  floors: () => fitted.rooms ? Array.from({ length: top - 1 }, (_, i) => ({ y: floorY(i + 1), items: furniture(i + 1) })) : [],
  // The shop's inside north-west corner and size, for the game to furnish.
  shop: { x: inner.east - salon.width, z: stair.south + .12, width: salon.width, depth: salon.depth },
  // Where the meter bank hangs: on the south side wall inside the foot of the stair, facing north.
  meterWall: { x: -2.17, z: stair.south - .02, facing: Math.PI },
  lot,
  build: meiBuilding,
  contains: inLot,
  open: buildingRoute,
  elevation: buildingElevation,
  ceiling: buildingCeiling,
  climbing: onFlights,
  // Names a place inside the walls. The doorstep still belongs to the street.
  place: (x: number, z: number, y: number) => inLot(x, z) && x < lot.east ? buildingPlace(x, z, y) : undefined,
  // One lamp that follows the viewer from floor to floor. A bare building has no fittings.
  lamp(scene: T.Scene) {
    const lamp = light(scene, [-4.5, 2.3, 0], '#d9d6c4', 2.2, 7)
    return (pos: T.Vector3, night = true) => {
      // Inside Mei's home it stands in for her own lamps, so her things are lit from where the walls are.
      const at = meiLampAt(pos)
      lamp.color.set(at ? night ? '#ffd9a8' : '#dbe8ff' : '#d9d6c4')
      lamp.intensity = at ? night ? 1.6 : 1.3 : 2.2
      if (at) lamp.position.set(at[0], at[1] - .25, at[2])
      else if (inLot(pos.x, pos.z) && levelAt(pos.y) >= 0) lamp.position.set(-4.5, pos.y + 2.2, Math.max(-3, Math.min(2, pos.z)))
    }
  },
  starts: {
    meiDoor: { x: -.2, z: -3.1, yaw: Math.PI / 2 },
    meiStair: { x: -2.1, z: -3.6, yaw: Math.PI / 2, pitch: -.15 },
    meiFloor: { x: -2.2, z: -1.6, y: floorY(1), yaw: 2.4, pitch: 0 },
    meiRoof: { x: -2.2, z: -1.4, y: floorY(top), yaw: 2.2, pitch: .05 },
    meiStreet: { x: .5, z: 1.6, yaw: 1.3, pitch: .15 },
  },
}

export { loadMeiFloors } from './lighting'
