import type { WalkFootprint } from '../../../../../engine/ready-made/index'
import { entryGoing, bays, corridor, door, doorZ, flats, floors, floorY, landingHood, lot, openFlat, rearWall, stair, toiletEnd, toiletSide, top } from './plan'

// Footprints of walls and furniture, filled in by the builder so that what is drawn is what blocks.
export const solids: WalkFootprint[][] = Array.from({ length: top + 1 }, () => [])

export function loadWingSolids(floors: WalkFootprint[][] | undefined) {
  // Publishing adds these from the same builders that make the visible scene.
  // An older pack may omit the table.
  if (!Array.isArray(floors) || floors.length !== solids.length) return
  for (const [index, room] of floors.entries()) {
    if (!Array.isArray(room)) continue
    solids[index].length = 0
    for (const bounds of room) {
      if (Array.isArray(bounds) && bounds.length === 4 && bounds.every(Number.isFinite) &&
          bounds[0] < bounds[1] && bounds[2] < bounds[3]) solids[index].push(bounds)
    }
  }
}

const blocked = (n: number, x: number, z: number, r: number) =>
  solids[n].some(([a, b, c, d]) => {
    const at = a === lot.west ? x - rearWall(z) + lot.west : x
    return at > a - r && at < b + r && z > c - r && z < d + r
  })

export function levelAt(y: number) {
  for (let n = 0; n <= top; n++) if (Math.abs(y - floorY(n)) < .3) return n
  return -1
}

const steps = (t: number, count: number) => Math.max(0, Math.min(count, 2 * t, t + .5))

// The height of the stair under a point between the landing and the far end, choosing the turn nearest the last height.
function climb(x: number, z: number, y: number) {
  const south = z > stair.divide
  if (south && x >= stair.landing) {
    const at = steps((stair.foot - x) / entryGoing, 16) * floorY(1) / 16
    if (Math.abs(at - y) < .52) return at
  }
  if (x > stair.end) return
  for (let n = 1; n < top; n++) {
    const h = floorY(n + 1) - floorY(n)
    const t = (south ? stair.turn - x : x - stair.landing) / stair.tread
    const at = floorY(n) + (x > stair.turn ? h / 2 : (south ? h / 2 : 0) + steps(t, 8) * h / 16)
    if (Math.abs(at - y) < .52) return at
  }
}

export const onStair = (x: number, z: number) => x > stair.landing && z > stair.inner

function inRoom(n: number, x: number, z: number, r: number) {
  return floors[n]?.some((_, b) => {
    if (openFlat(n, b) && Math.abs(x - corridor) < .08 + r && Math.abs(z - doorZ(b)) < .42 - r) return true
    return x > corridor + .05 + r && x < lot.east - r && z > bays[b][0] + .05 + r && z < bays[b][1] - .05 - r
  })
}

export function wingRoute(x: number, z: number, r: number, y: number) {
  if (x > -1.05 || z > lot.south || z < lot.north) return false
  // The street door and the short way in to the foot of the stair.
  if (x > lot.east - r) return y < .2 && z > door.clearFrom + r && z < door.to - .06 - r
  if (z > lot.south - r || x < rearWall(z) + r) return false
  if (y < .2 && x > stair.foot && x < stair.foot + .09 + r && z < stair.divide + r) return false
  if (z > stair.inner && x > stair.landing) {
    if (y < .2 && x > stair.foot) return z > stair.inner + .05 + r &&
      (x >= stair.foot + r || z > stair.divide + .05 + r)
    if (z < stair.inner + .06 + r) return false
    // The rail or wall between the two halves of the stair.
    if (Math.abs(z - stair.divide) < .05 + r && (x < stair.turn - r + .001 || (y < 2.6 && x > stair.turn - r))) return false
    const level = climb(x, z, y)
    if (level === undefined) return false
    // At 1.10 m the hood catches the player at shoulder height. Keep the
    // corner round for both the camera boom and the walking radius.
    if (level === landingHood.floor && x >= stair.end - landingHood.depth - r) {
      const dx = Math.max(0, stair.end - landingHood.depth - x)
      const dz = Math.max(0, Math.abs(z - landingHood.z) - landingHood.width / 2)
      return dx * dx + dz * dz > r * r
    }
    return true
  }
  const n = levelAt(y)
  if (n < 1) return false
  if (n === top) return (x <= stair.landing || z <= stair.inner - r || z > stair.inner) && !blocked(n, x, z, r)
  // The landing and the corridor along the back.
  if (z > stair.inner - r && x <= stair.landing) return true
  if (x < corridor - .05 - r) return z > lot.north + r && !blocked(n, x, z, r)
  return !!inRoom(n, x, z, r) && !blocked(n, x, z, r)
}

export function wingElevation(x: number, z: number, y: number) {
  // The street vestibule extends past the first riser on both sides of the divider.
  if (x >= stair.foot && z > stair.inner) return 0
  if (onStair(x, z)) return climb(x, z, y) ?? y
  const n = levelAt(y)
  return n < 0 ? y : floorY(n)
}

export function wingCeiling(x: number, z: number, y: number) {
  if (x > lot.east) return 2.3
  if (onStair(x, z)) return wingElevation(x, z, y) + 2.35
  const n = levelAt(y)
  return n === top ? Infinity : floorY(n + 1) - .2
}

export function wingPlace(x: number, z: number, y: number) {
  const n = levelAt(y)
  if (n === top) return 'Kwong Wing rooftop'
  if (onStair(x, z) || n < 1) return 'Stairwell'
  const floor = n + ' / F'
  if (x <= corridor) return floor
  const bay = bays.findIndex(([north, south]) => z >= north && z <= south)
  if (bay < 0) return floor
  return (x < toiletEnd && z < toiletSide(bay) ? 'Toilet' : flats[floors[n][bay]].name) + ' ' + floor
}
