import { inWellEntry, wellEntry } from './buildings/kwong-wing/site'
import { cityAt, cityCeiling, cityPlace } from './ground/city/plan'
import { roofAt, roofName } from './ground/city/roof-plan'
import { link, onLink } from './crossing'
import { sites } from './ground/sites'
import { businesses } from './ground/tung-tau-tsuen/shops/plan'
import { gate, northAt } from './ground/tung-tau-tsuen/approach/plan'
import { laneHeight } from './ground/kwong-ming/grade'
import { inAlley, workshop } from './ground/kwong-ming/plan'
import { coverAt } from './ground/kwong-ming/tunnel-plan'
import { bend, inTurn, streetLocal } from './survey/south'
import { arrivalAt, passage, porkShop, outsideAt, street } from './ground/south/walk/plan'
import { laneShopAt } from './ground/south/walk/lane-shops'

let survey = false

export function useCitySurvey(enabled: boolean) {
  survey = enabled
}

export function ceilingAt(x: number, z: number, y = 0) {
  if (survey && roofAt(x,z,y)) return Infinity
  if (onLink(x, z, y)) return link.y + link.head
  const site = sites.find(s => s.contains(x,z))?.ceiling(x,z,y) ?? Infinity
  // The rooms built across the lane hang over it, at street level only.
  return y < 1.5 ? Math.min(site, coverAt(x, z), survey ? cityCeiling(x, z) : Infinity) : site
}

export function isClimbing(x: number, z: number) {
  return sites.some(s => s.climbing(x,z))
}

export function elevation(x: number, z: number, y = 0) {
  const roof = survey && roofAt(x,z,y)
  if (roof) return roof.y
  if (onLink(x, z, y)) return link.y
  return laneHeight(x,z) || sites.find(s => s.contains(x,z))?.elevation(x,z,y) || 0
}

// Keep the model just clear of the tread. Feed only the surface height back to
// elevation: a stair with no matching flight can return its input unchanged.
const sole = .006
export function walkingHeight(x: number, z: number, previous: number) {
  return elevation(x, z, previous - sole) + sole
}

// Mei has no home while her building stands empty.
export function atHome(_x: number, _z: number, _y?: number) {
  return false
}

const routes = [inAlley, outsideAt, northAt]

export function openAt(x: number, z: number, radius = 0.21, y = 0) {
  if (survey && roofAt(x,z,y,radius)) return true
  if (onLink(x, z, y, radius)) return true
  if (sites.some(s => s.contains(x,z) && s.open(x,z,radius,y))) return true
  // Upstairs there is only the building to stand in.
  if (y < .5 && sites.some(s => s.outside?.(x,z,radius))) return true
  return y < .5 && (routes.some(contains => contains(x, z, radius)) || (survey && cityAt(x, z, radius)))
}

export function placeAt(x: number, z: number, y = elevation(x,z)) {
  const roof = survey && roofAt(x,z,y)
  if (roof) return roofName(roof.lot)
  if (onLink(x, z, y)) return '9 / F workshop crossing'
  for (const site of sites) {
    const room = site.place(x,z,y)
    if (room) return room
  }
  const city = survey && y < .5 && cityPlace(x,z)
  if (city) return city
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
  if (x < wellEntry.east && inWellEntry(x,z,0) && y<.1) return 'Lightwell'
  if (z > 7 && Math.abs(x) < 1.45) return 'Water standpipe'
  if (x > .97 && z>.04 && z<2.41) return 'Provisions shop'
  if (x > 1.7 && z < 0 && z > -7.1) return z < workshop.partition ? 'Repair stall' : 'Noodle workshop'
  return 'Kwong Ming Street'
}
