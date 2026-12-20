import { core, firstY, hall, nextFlight, secondY } from './plan'

const { steps, rise, tread } = nextFlight
const { east: start, west: end } = core
const storey = steps * rise
const north = hall[0] - tread * steps / 2
export const sideWall = .43
export const centerWall = .42
const middle = (start + end) / 2
// Wing On stands 12 storeys: the ground floor and 11 above it, then the roof. The resident drawings give 10 to 14.
export const flights = 11
// The floors with flats to walk into. Above them the landings have shut doors.
export const homes = 5
export const roof = { west: end - 9.23, east: end, north: -5.6, south: 3.4, y: firstY + flights * storey }
export const roofShift = roof.west + 49

export function onRoof(y: number) {
  return y > roof.y - .3
}

// Each revolution repeats the same footprint. Pick the tread next to the last height.
export function ascentY(x: number, z: number, y: number) {
  if (x < end) return onRoof(y) ? roof.y : secondY
  const run = x > middle ? hall[0] - z : z - north
  const n = run / tread
  const lift = Math.max(0, Math.min(steps/2, 2*n, n+.5)) * rise
  const base = firstY + (x > middle ? 0 : storey/2) + lift
  const upper = base + Math.max(0, Math.round((y - base) / storey)) * storey
  // Below 1 / F the same turn has slightly taller steps.
  const ground = (x > middle ? 0 : firstY/2) + lift * firstY / storey
  return Math.abs(ground - y) < Math.abs(upper - y) ? ground : upper
}

export function upperRoute(x: number, z: number, r: number, y: number) {
  const landing = z > hall[0] + r && z < hall[1] - r
  if (x < end) {
    // The pigeon loft stands in the north-west corner of the roof.
    return onRoof(y) && x > roof.west+.08+r && z > roof.north+.08+r &&
      z < roof.south-.08-r && (x < end-.08-r || landing) &&
      !(x < roof.west+2.45+r && z < roof.north+1.15+r) &&
      // The lashed aerial mast.
      !(x > roof.west+1.9-r && x < roof.west+4.7+r && z > .8-r && z < 2.2+r)
  }
  if (x > start) return false
  if (z <= north-1.3+r || z >= hall[1]-r) return false
  // The street comes in from the east. The floors with rooms, and the roof, open to the west.
  if (x > start-.12-r && !(landing && y<.52)) return false
  const exit = onRoof(y) || (y > firstY-.3 && y < firstY+(homes-1)*storey+.3)
  if (x < end+.12+r && !(landing && exit)) return false
  if (z < hall[0]+r && (x < end+sideWall+r || x > start-sideWall-r)) return false
  if (z > north-r && z < hall[0]+r && Math.abs(x-middle) < centerWall+r) return false
  if(y<.52 && x<middle && z<hall[0]+r)return false
  if(y>roof.y-.52 && x>middle && z<hall[0]+r)return false
  const next = ascentY(x,z,y)
  return next >= -.001 && next <= roof.y+.001 && Math.abs(next-y) < .52
}
