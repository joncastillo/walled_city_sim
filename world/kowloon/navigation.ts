import { householdFloor, residentialRoute } from './kwong-ming/workshop/upper/households'
import { roof, onRoof } from './kwong-ming/workshop/upper/ascent'
import { gate, northAt } from './tung-tau-tsuen/approach/plan'
import { laneHeight } from './kwong-ming/workshop/grade'
import { inAlley } from './kwong-ming/workshop/plan'
import { front, insideHome } from './kwong-ming/workshop/home-plan'
import { insideSalon } from './kwong-ming/workshop/salon'
import { ceilingAt, elevation as stairHeight, inStair, isClimbing } from './kwong-ming/workshop/stair-plan'
import { hall, firstY, nextFlight, inUpperRoom, partition } from './kwong-ming/workshop/upper/plan'
import { outsideAt, street } from './south/walk/plan'

export { ceilingAt, isClimbing }

export function elevation(x: number, z: number, y?: number) {
  return laneHeight(x,z) || stairHeight(x,z,y)
}

export function atHome(x: number, z: number) {
  return z < hall[0] - partition && inUpperRoom(x, z, 0)
}

const routes = [inAlley, insideHome, insideSalon, outsideAt, northAt]

export function openAt(x: number, z: number, radius = 0.21, y?: number) {
  return inStair(x,z,radius,y) || routes.some((contains) => contains(x, z, radius))
}

export function placeAt(x: number, z: number, y = elevation(x,z)) {
  if (z <= gate.z) return 'Tung Tau Tsuen Road'
  if (northAt(x, z, 0)) return 'North passage'
  if (outsideAt(x, z, 0)) {
    if (x < street.west) return 'South passage'
    return z > street.south ? 'Sundries shop' : 'South street'
  }
  if (residentialRoute(x,z,0,y)) {
    const level = householdFloor(y)
    if (z > hall[1]) return 'Neighbouring flat ' + (level+1) + '/F'
    if (level > 0) return (level+1) + ' / F'
  }
  if (atHome(x, z)) return "Mei's home"
  if (z > front && insideHome(x, z, 0)) return 'Neighbouring flat'
  if (insideSalon(x, z, 0) && x < -1.5) return 'Barber shop'
  if (inStair(x, z, 0, y)) {
    if (isClimbing(x, z)) return 'Stairwell'
    if (x < roof.east && onRoof(y)) return 'Rooftop'
    if (x <= nextFlight.start && x >= nextFlight.end && z < hall[0]) return 'Half-landing'
    if (x <= nextFlight.start && x >= nextFlight.end)
      return (1 + Math.round((y-firstY)/(nextFlight.steps*nextFlight.rise))) + ' / F'
    if (x <= nextFlight.end) return z > hall[1] ? 'Laundry' : 'Second floor'
    if (elevation(x, z) > 0) return 'First floor'
  }
  if (x > 1.7 && z < 0 && z > -6) return 'Noodle workshop'
  return 'Kwong Ming Street'
}
