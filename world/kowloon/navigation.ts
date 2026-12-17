import { roof, flights } from './kwong-ming/workshop/upper/ascent'
import { gate, northAt } from './tung-tau-tsuen/approach/plan'
import { inAlley } from './kwong-ming/workshop/plan'
import { front, insideHome } from './kwong-ming/workshop/home-plan'
import { insideSalon } from './kwong-ming/workshop/salon'
import { ceilingAt, elevation, inStair, isClimbing } from './kwong-ming/workshop/stair-plan'
import { hall, nextFlight, inUpperRoom, partition } from './kwong-ming/workshop/upper/plan'
import { outsideAt, street } from './south/walk/plan'

export { ceilingAt, elevation, isClimbing }

export function atHome(x: number, z: number) {
  return z < hall[0] - partition && inUpperRoom(x, z, 0)
}

const routes = [inAlley, insideHome, insideSalon, inStair, outsideAt, northAt]

export function openAt(x: number, z: number, radius = 0.21) {
  return routes.some((contains) => contains(x, z, radius))
}

export function placeAt(x: number, z: number) {
  if (z <= gate.z) return 'Tung Tau Tsuen Road'
  if (northAt(x, z, 0)) return 'North passage'
  if (outsideAt(x, z, 0)) {
    if (x < street.west) return 'South passage'
    return z > street.south ? 'Sundries shop' : 'South street'
  }
  if (atHome(x, z)) return "Mei's home"
  if (z > front && insideHome(x, z, 0)) return 'Neighbouring flat'
  if (insideSalon(x, z, 0) && x < -1.5) return 'Barber shop'
  if (inStair(x, z, 0)) {
    if (isClimbing(x, z)) return 'Stairwell'
    if (x < roof.east) return 'Rooftop'
    for (const [index,f] of flights.entries())
      if (x <= f.end && x >= f.landing) return (3+index) + ' / F'
    if (x <= nextFlight.end) return z > hall[1] ? 'Laundry' : 'Second floor'
    if (elevation(x, z) > 0) return 'First floor'
  }
  if (x > 1.7 && z < 0 && z > -6) return 'Noodle workshop'
  return 'Kwong Ming Street'
}
