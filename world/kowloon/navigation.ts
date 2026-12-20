import { inWing, lot } from './kwong-ming/wing-on/plan'
import { wingPlace, wingRoute, wingElevation, wingCeiling } from './kwong-ming/wing-on/walk'
import { stair as wingStair } from './kwong-ming/wing-on/plan'
import { inLot } from './mei-building/plan'
import { buildingRoute, buildingElevation, buildingCeiling, buildingPlace, onFlights } from './mei-building/walk'
import { businesses } from './tung-tau-tsuen/shops/plan'
import { gate, northAt } from './tung-tau-tsuen/approach/plan'
import { laneHeight } from './kwong-ming/workshop/grade'
import { inAlley, workshop, toiletFront, toiletZ } from './kwong-ming/workshop/plan'
import { passage, porkShop, outsideAt, street } from './south/walk/plan'
import { laneShopAt } from './south/walk/lane-shops'

export function ceilingAt(x: number, z: number, y = 0) {
  if (inWing(x,z)) return wingCeiling(x,z,y)
  return inLot(x,z) ? buildingCeiling(x,z,y) : Infinity
}

export function isClimbing(x: number, z: number) {
  if (inWing(x,z)) return x > wingStair.landing && x < wingStair.turn && z > wingStair.inner
  return onFlights(x,z)
}

export function elevation(x: number, z: number, y = 0) {
  if (laneHeight(x,z)) return laneHeight(x,z)
  if (inWing(x,z)) return wingElevation(x,z,y)
  return inLot(x,z) ? buildingElevation(x,z,y) : 0
}

// Mei has no home while her building stands empty.
export function atHome(_x: number, _z: number, _y?: number) {
  return false
}

const routes = [inAlley, outsideAt, northAt]

export function openAt(x: number, z: number, radius = 0.21, y = 0) {
  if (inWing(x,z) && wingRoute(x,z,radius,y)) return true
  if (inLot(x,z) && buildingRoute(x,z,radius,y)) return true
  // Upstairs there is only the building to stand in.
  return y < .5 && routes.some((contains) => contains(x, z, radius))
}

export function placeAt(x: number, z: number, y = elevation(x,z)) {
  if (inWing(x,z) && x < lot.east) return wingPlace(x,z,y)
  if (z <= gate.z) return 'Tung Tau Tsuen Road'
  if (northAt(x, z, 0)) {
    const shop = businesses.find(b => Math.abs(x - gate.x - b.x) < 1.4)
    return z < gate.z + 3.8 && shop ? shop.name : 'North passage'
  }
  if (outsideAt(x, z, 0)) {
    const room = z < street.north && laneShopAt(x, z, 0)
    if (room) return room.kind === 'dentist' ? 'Dentist' : 'Wah Sing'
    if (x < street.west) return z < passage.north ? 'Bicycle repair' : 'South passage'
    if (z <= street.south) return 'South street'
    return x < porkShop.east + .2 ? 'Roast pork workshop' : 'Sundries shop'
  }
  if (inLot(x,z) && x < -1.45) return buildingPlace(x,z,y)
  if (x< -toiletFront && Math.abs(z-toiletZ)<.91 && y<.1) return 'Common toilet'
  if (z > 8.1 && Math.abs(x) < 1.45) return 'Water standpipe'
  if (x > .97 && z>.04 && z<2.41) return 'Provisions shop'
  if (x > 1.7 && z < 0 && z > -7.1) return z < workshop.partition ? 'Repair stall' : 'Noodle workshop'
  return 'Kwong Ming Street'
}
