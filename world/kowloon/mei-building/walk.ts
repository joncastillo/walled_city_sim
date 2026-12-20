import { floorY, inLot, inner, roofBlocks, stair, stairDoor, top } from './plan'
import { nameOf, rect, street, upper, doorway } from './layout'

export function levelAt(y: number) {
  for (let n = 0; n <= top; n++) if (Math.abs(y - floorY(n)) < .3) return n
  return -1
}

const steps = (t: number) => Math.max(0, Math.min(8, 2 * t, t + .5))
export const onFlights = (x: number, z: number) => x < stair.entry && x > stair.west && z < stair.south && z > inner.north

// The height of the stair under a point, choosing the turn nearest the last height.
function climb(x: number, z: number, y: number) {
  const south = z > stair.mid
  for (let n = 0; n < top; n++) {
    const h = floorY(n + 1) - floorY(n)
    const t = (south ? x - stair.turn : stair.entry - x) / stair.tread
    const at = floorY(n) + (x <= stair.turn ? h / 2 : (south ? h / 2 : 0) + steps(t) * h / 16)
    if (Math.abs(at - y) < .52) return at
  }
}

export function buildingRoute(x: number, z: number, r: number, y: number) {
  if (!inLot(x, z)) return false
  const n = levelAt(y)
  if (onFlights(x, z)) {
    if (x < stair.west + r || z < inner.north + r || z > stair.south - r) return false
    if (x > stair.turn - r && Math.abs(z - stair.mid) < .05 + r) return false
    return climb(x, z, y) !== undefined
  }
  if (n < 0) return false
  if (n === 0) {
    // In from the lane to the foot of the stair, or into one of the open rooms.
    if (z < stair.south) return x >= stair.entry && z > inner.north + r && z < stair.south - r
    return street.some(p => { const a = rect(p); return x > a.west + r && z > a.north + r && z < a.south - r })
  }
  const landing = x >= stair.entry && x < inner.east - r && z > inner.north + r && z < stair.south - r
  const stairway = x > stairDoor.from + r && x < stairDoor.to - r && z >= stair.south - r && z <= stair.south + .12 + r
  if (n === top) {
    if (roofBlocks.some(([a, b, c, d]) => x > a - r && x < b + r && z > c - r && z < d + r)) return false
    const deck = x > inner.west + r && x < inner.east - r && z < inner.south - r && z > inner.north + r &&
      !(x > stair.west - .12 - r && z < stair.south + .12 + r)
    return landing || stairway || deck
  }
  return landing || stairway || upper.some(p => {
    const a = rect(p)
    if (x > a.west + r && x < a.east - r && z > a.north + r && z < a.south - r) return true
    if (!p.room.door) return false
    const door = doorway(p)
    return x > door.west + r && x < door.east - r && z >= door.north - r && z <= door.south + r
  })
}

export function buildingElevation(x: number, z: number, y: number) {
  if (onFlights(x, z)) return climb(x, z, y) ?? y
  const n = levelAt(y)
  return n < 0 ? y : floorY(n)
}

export function buildingCeiling(x: number, z: number, y: number) {
  if (x > inner.east) return Infinity
  if (onFlights(x, z)) return buildingElevation(x, z, y) + 2.35
  const n = levelAt(y)
  return n === top ? Infinity : floorY(n + 1) - .2
}

export function buildingPlace(x: number, z: number, y: number) {
  const n = levelAt(y)
  if (onFlights(x, z) || n < 0) return 'Stairwell'
  if (n === top) return 'Rooftop'
  const inside = (n ? upper : street).find(p => { const a = rect(p); return x > a.west && x < a.east && z > a.north && z < a.south })
  if (n) return inside ? nameOf(inside, n) + ', ' + n + ' / F' : n + ' / F'
  return z < stair.south ? 'Stairwell' : inside?.room.name ?? 'Ground floor'
}
