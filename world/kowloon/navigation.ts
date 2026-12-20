import { hasSharedToilet, corridorEdge, householdFloor, residentialRoute } from './kwong-ming/workshop/upper/households'
import { inWing, lot } from './kwong-ming/wing-on/plan'
import { wingPlace } from './kwong-ming/wing-on/walk'
import { roof, onRoof } from './kwong-ming/workshop/upper/ascent'
import { businesses } from './tung-tau-tsuen/shops/plan'
import { gate, northAt } from './tung-tau-tsuen/approach/plan'
import { laneHeight } from './kwong-ming/workshop/grade'
import { inAlley, workshop, toiletFront, toiletZ } from './kwong-ming/workshop/plan'
import { insideSalon } from './kwong-ming/workshop/salon'
import { ceilingAt, elevation as stairHeight, inStair, isClimbing } from './kwong-ming/workshop/stair-plan'
import { secondY, homeY, loftY, hall, firstY, nextFlight, inUpperRoom, partition } from './kwong-ming/workshop/upper/plan'
import { passage, porkShop, outsideAt, street } from './south/walk/plan'
import { laneShopAt } from './south/walk/lane-shops'

export { ceilingAt, isClimbing }

export function elevation(x: number, z: number, y?: number) {
  return laneHeight(x,z) || stairHeight(x,z,y)
}

export function atHome(x: number, z: number, y = homeY) {
  return x > -12.54 && x < (y>homeY+.52 ? -10.72 : -7.8) && y >= homeY-.1 && y <= loftY+.1 && z < hall[0]-partition && z > -5.72
}

const routes = [inAlley,  insideSalon, outsideAt, northAt]

export function openAt(x: number, z: number, radius = 0.21, y?: number) {
  return inStair(x,z,radius,y) || routes.some((contains) => contains(x, z, radius))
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
  if(x>=nextFlight.end && x<=nextFlight.start && z>.04 && Math.abs(y-secondY)<.1) return 'Workshop'
  if (residentialRoute(x,z,0,y)) {
    const level = householdFloor(y)
    if (z<hall[0]) return level ? 'Rear flat '+(level+1)+'/F' : 'Storeroom'
    if (z>corridorEdge && level===0) return x < -10.11 ? 'Metal workshop' : 'Stockroom'
    if (z>corridorEdge && level===1) return 'Workshop'
    if (z > corridorEdge) return 'Neighbouring flat ' + (level+1) + '/F'
    if (level > 0) return (level+1) + ' / F'
  }
  if (atHome(x,z,y)) return y>loftY-.1 ? 'Sleeping loft 4/F' : "Mei's home 3/F"
  if (x< -toiletFront && Math.abs(z-toiletZ)<.91 && y<.1) return 'Common toilet'
  if (x>=-7.42 && hasSharedToilet(y) && Math.abs(z+1.1)<.91) return 'Common toilet'
  if (z > 8.1 && Math.abs(x) < 1.45) return 'Water standpipe'
  if (insideSalon(x, z, 0) && x < -.97) return 'Hair salon'
  if (inStair(x, z, 0, y)) {
    if (isClimbing(x, z)) return 'Stairwell'
    if (x < roof.east && onRoof(y)) return 'Rooftop'
    if (x <= nextFlight.start && x >= nextFlight.end && z < hall[0]) return 'Half-landing'
    if (x <= nextFlight.start && x >= nextFlight.end)
      return (1 + Math.round((y-firstY)/(nextFlight.steps*nextFlight.rise))) + ' / F'
    if (x <= nextFlight.end) return z > hall[1] ? 'Laundry' : 'Second floor'
    if (elevation(x, z) > 0) return 'First floor'
  }
  if (x > .97 && z>.04 && z<2.41) return 'Provisions shop'
  if (x > 1.7 && z < 0 && z > -7.1) return z < workshop.partition ? 'Repair stall' : 'Noodle workshop'
  return 'Kwong Ming Street'
}
