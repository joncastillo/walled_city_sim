import { meiStarts } from './addresses'
// Mei's building as one module. The game uses only what is exported here; see README.md.
import * as T from 'three'
import { light } from '../../../../../engine/objects'
import { meiBuilding } from './build'
import { floorY, inLot, lot, top, inner } from './plan'
import { buildingCeiling, buildingElevation, buildingPlace, buildingRoute, levelAt, onFlights } from './walk'

import { fitted, furniture, units } from './layout'
import { salon } from './rooms/salon'
import { stair } from './plan'
export { aerials } from './aerials'
export { eighthFittings } from './eighth-fittings'
// Study captures light the room under the camera.
export { lightRooms, switchRooms } from './switching'
import { lamps, lampGlass } from './lamps'
import { bakedLamps } from './baked-lamps'
import { fittedLamps } from './lights'
import { lampPower, lightRooms, switchRooms } from './switching'
import { landingLamp, tenthLamps } from './tenth-lamps'
import { eighthLamps } from './eighth-lamps'
import { updateAreaLight } from '../../../../../engine/lighting/area-light'
export { litRooms, litFiles } from './areas'
export { paintWallsAhead, wallsPainted } from './wall-pictures'
import { meiFloor, meiToilet } from './mei-finish'
import { toilets } from './plan'
import { atticBox, atticBulb } from './attic-finish'

// The bare building: walls, floors and plain stairs, with no fitted rooms. A device that cannot hold the rooms
// calls leaveBare before the street is built. The Building 1 part files are then not needed either.
export function leaveBare() { fitted.rooms = false }
export const roomsFitted = () => fitted.rooms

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

const meiNightLamp = { colour: '#ffd9a8', power: 1.6 }
const belowFitting = .25

// The 8/F attic is walled off from where the follow lamp stands, so up there the lamp goes to the attic's own bulb.
function atticLampAt(pos: T.Vector3) {
  const a = atticBox(), up = pos.y - a.y
  if (up > 0 && up < 2.6 && pos.x > a.west && pos.x < a.east && pos.z > a.north && pos.z < a.south) return atticBulb()
}

export const building = {
  units,
  floorY,
  // What the game is to draw in the rooms of each floor, and that floor's height.
  floors: () => fitted.rooms ? Array.from({ length: top - 1 }, (_, i) => ({ y: floorY(i + 1), items: furniture(i + 1) })) : [],
  // The shop's inside north-west corner and size, for the game to furnish.
  shop: { x: inner.east - salon.width, z: stair.south + .12, width: salon.width, depth: salon.depth },
  // The barber's place among the room's posts, which the game moves with him.
  shopPost: salon.posts![salon.posts!.length - 1],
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
  // A light at each drawn fitting, which stays where it is, and one lamp for the floors that have no fittings yet.
  lamp(scene: T.Scene) {
    // The game draws only the lights nearest the camera (engine/mobile-lights.ts), so these add no shader cost.
    const fixed = (fitted.rooms ? fittedLamps() : []).map(fitting => {
      const { at: [x, y, z], kind } = fitting, bulb = kind === 'bulb'
      const one = light(scene, [x, y - .25, z], bulb ? '#ffd9a8' : '#e2ecdc', lampPower(fitting), bulb ? 3 : 4)
      // These burn by day too, so the daylight switch leaves them alone. The chunk export reads their full power,
      // as a room's lamps are off until the viewer walks in.
      one.userData.daylight = true
      one.userData.power = one.intensity
      return { one, power: one.intensity }
    })
    // The 8/F and 10/F tubes, which nothing switches.
    for (const { at: [x, y, z] } of fitted.rooms ? [...eighthLamps, ...tenthLamps] : []) {
      const one = light(scene, [x, y - .25, z], '#e2ecdc', 1.5, 4)
      one.userData.daylight = true
      one.userData.power = one.intensity
      fixed.push({ one, power: one.intensity })
    }
    // The 10/F landing's bulb, shared and always on.
    if (fitted.rooms) {
      const [x, y, z] = landingLamp, one = light(scene, [x, y - .12, z], '#ffd9a8', 1.15, 4)
      one.userData.daylight = true
      one.userData.power = one.intensity
      fixed.push({ one, power: one.intensity })
    }
    // The floors above 3/F have baked light here. Unreal has none, so list their lamps for the export alone.
    if (fitted.rooms) {
      const upstairs = new T.Object3D()
      upstairs.userData.fixedLamps = bakedLamps().map(({ at, kind }) => ({
        at: [...at], color: new T.Color(kind === 'bulb' ? '#ffd9a8' : '#e2ecdc').toArray(),
        strength: kind === 'bulb' ? 1 : 1.4, reach: kind === 'bulb' ? 3 : 4, lit: true, fill: false, room: true,
      }))
      scene.add(upstairs)
    }
    const rest: [number, number, number] = [-4.5, 2.3, 0]
    const lamp = light(scene, rest, '#d9d6c4', 2.2, 7)
    // Keep the authored home lights in streamed exports, wherever the camera parked this movable light.
    lamp.userData.chunkLights = [
      { at: rest, color: lamp.color.toArray(), strength: lamp.intensity, reach: lamp.distance,
        lit: true, fill: false, room: false },
      ...(fitted.rooms ? [lamps.room, lamps.attic].map(([x, y, z]) => ({
        at: [x, y - belowFitting, z], color: lamp.color.clone().set(meiNightLamp.colour).toArray(),
        strength: meiNightLamp.power, reach: lamp.distance, lit: true, fill: false, room: true,
      })) : []),
    ]
    const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
    let ready = false
    return (pos: T.Vector3, night = true) => {
      // On the first frame everything is in the scene and its shaders are not built yet.
      if (!ready && fitted.rooms) lightRooms(scene)
      ready = true
      const lit = switchRooms(pos, performance.now(), still)
      updateAreaLight(pos)
      // Indoors only the viewer's own storey is lit. Lights have no walls to stop them, and a phone draws five.
      const indoors = inLot(pos.x, pos.z)
      for (const [i, { one, power }] of fixed.entries()) {
        const up = one.position.y - pos.y
        one.intensity = !indoors || (up > .4 && up < 4.3) ? power * (lit[i] ?? 1) : 0
      }
      // Inside Mei's home it stands in for her own lamps, so her things are lit from where the walls are.
      const at = meiLampAt(pos) ?? (fitted.rooms ? atticLampAt(pos) : undefined)
      lamp.color.set(at ? night ? meiNightLamp.colour : '#dbe8ff' : '#d9d6c4')
      lamp.intensity = at ? night ? meiNightLamp.power : 1.3 : 2.2
      if (at) lamp.position.set(at[0], at[1] - belowFitting, at[2])
      // From the street to 2/F the fittings light the building, so this one does not follow the viewer there.
      // The bare building has no fittings, so there it follows from 1/F up.
      else if (!indoors || pos.y < floorY(fitted.rooms ? 3 : 1) - .3) {
        // Parked in the salon, under the floor from 1/F up.
        lamp.position.set(...rest)
        if (indoors && pos.y > floorY(1) - .3) lamp.intensity = 0
      }
      else if (fitted.rooms) { if (levelAt(pos.y) >= 0) lamp.position.set(-4.5, pos.y + 2.2, Math.max(-3, Math.min(2, pos.z))) }
      // The only lamp of the bare building stands in the viewer's own room, bright enough to show its walls and
      // hung low enough to reach its ceiling.
      else {
        lamp.intensity = 7
        if (levelAt(pos.y) >= 0) lamp.position.set(Math.max(inner.west + .5, Math.min(inner.east - .5, pos.x)), pos.y + 1.9,
          Math.max(-3, Math.min(2, pos.z)))
      }
    }
  },
  starts: meiStarts,
}

export { loadMeiFloors } from './lighting'
