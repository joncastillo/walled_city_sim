import { link, onLink } from './crossing'
import { inWing, lot } from './buildings/kwong-wing/plan'
import { wingPlace, wingRoute, wingElevation, wingCeiling } from './buildings/kwong-wing/walk'
import { stair as wingStair } from './buildings/kwong-wing/plan'
import { building } from './buildings/mei-building'
import { inWell } from './buildings/kwong-wing/lightwell'
import { businesses } from './ground/tung-tau-tsuen/shops/plan'
import { gate, northAt } from './ground/tung-tau-tsuen/approach/plan'
import { laneHeight } from './ground/kwong-ming/grade'
import { inAlley, workshop, toiletFront, toiletZ } from './ground/kwong-ming/plan'
import { bend, inTurn, streetLocal } from './ground/south/walk/alignment'
import { arrivalAt, passage, porkShop, outsideAt, street } from './ground/south/walk/plan'
import { laneShopAt } from './ground/south/walk/lane-shops'

export function ceilingAt(x: number, z: number, y = 0) {
  if (onLink(x, z, y)) return link.y + link.head
  if (inWing(x,z)) return wingCeiling(x,z,y)
  return building.contains(x,z) ? building.ceiling(x,z,y) : Infinity
}

export function isClimbing(x: number, z: number) {
  if (inWing(x,z)) return x > wingStair.landing && x < wingStair.turn && z > wingStair.inner
  return building.climbing(x,z)
}

export function elevation(x: number, z: number, y = 0) {
  if (onLink(x, z, y)) return link.y
  if (laneHeight(x,z)) return laneHeight(x,z)
  if (inWing(x,z)) return wingElevation(x,z,y)
  return building.contains(x,z) ? building.elevation(x,z,y) : 0
}

// Mei has no home while her building stands empty.
export function atHome(_x: number, _z: number, _y?: number) {
  return false
}

const routes = [inAlley, outsideAt, northAt]

export function openAt(x: number, z: number, radius = 0.21, y = 0) {
  if (onLink(x, z, y, radius)) return true
  if (inWing(x,z) && wingRoute(x,z,radius,y)) return true
  if (building.contains(x,z) && building.open(x,z,radius,y)) return true
  // Upstairs there is only the building to stand in.
  if (y < .5 && inWell(x,z,radius)) return true
  return y < .5 && routes.some((contains) => contains(x, z, radius))
}

export function placeAt(x: number, z: number, y = elevation(x,z)) {
  if (onLink(x, z, y)) return '9 / F workshop crossing'
  if (y < .5 && inWell(x,z,0) && z > lot.south) return 'Lightwell'
  if (inWing(x,z) && x < lot.east) return wingPlace(x,z,y)
  if (z <= gate.z) return 'Tung Tau Tsuen Road'
  if (northAt(x, z, 0)) {
    const shop = businesses.find(b => Math.abs(x - gate.x - b.x) < 1.4)
    return z < gate.z + 3.8 && shop ? shop.name : 'North passage'
  }
  if (outsideAt(x, z, 0)) {
    if (arrivalAt(x,z,0)) return z-bend(x) < passage.north ? 'Bicycle repair' : 'South passage'
    if (inTurn(x,z,0)) return 'South passage'
    const local = streetLocal(x,z)
    x=local.x
    z=local.z
    const room = z < street.north && laneShopAt(x, z, 0)
    if (room) return room.kind === 'dentist' ? 'Dentist' : 'Wah Sing'
    if (z <= street.south) return 'South street'
    return x < porkShop.east + .2 ? 'Roast pork workshop' : 'Sundries shop'
  }
  const inBuilding = building.place(x,z,y)
  if (inBuilding) return inBuilding
  if (x< -toiletFront && Math.abs(z-toiletZ)<.91 && y<.1) return 'Lightwell'
  if (z > 7 && Math.abs(x) < 1.45) return 'Water standpipe'
  if (x > .97 && z>.04 && z<2.41) return 'Provisions shop'
  if (x > 1.7 && z < 0 && z > -7.1) return z < workshop.partition ? 'Repair stall' : 'Noodle workshop'
  return 'Kwong Ming Street'
}
