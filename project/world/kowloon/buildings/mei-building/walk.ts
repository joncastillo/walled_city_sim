import { firstEntry, floorY, inLot, inner, roofBlocks, stair, stairDoor, toilets, toiletWalls, top } from './plan'
import { atticFrom, doorWall, doorway, fitted, floorPlan, furniture, ladder, rect, street } from './layout'

export function levelAt(y: number) {
  for (let n = 0; n <= top; n++) if (Math.abs(y - floorY(n)) < .3) return n
  return -1
}

const steps = (t: number) => Math.max(0, Math.min(8, 2 * t, t + .5))
// Above the street every flight starts at the same place. The first one reaches further toward the street.
export const onFlights = (x: number, z: number, y = floorY(1)) =>
  x < (y < floorY(1) / 2 && z < stair.mid ? firstEntry : stair.entry) && x > stair.west && z < stair.south && z > inner.north

// The height of the stair under a point, choosing the turn nearest the last height.
function climb(x: number, z: number, y: number) {
  const south = z > stair.mid
  for (let n = 0; n < top; n++) {
    const h = floorY(n + 1) - floorY(n)
    const t = (south ? x - stair.turn : (n ? stair.entry : firstEntry) - x) / stair.tread
    const at = floorY(n) + (x <= stair.turn ? h / 2 : (south ? h / 2 : 0) + steps(t) * h / 16)
    if (Math.abs(at - y) < .52) return at
  }
}

const onLadder = (x: number, z: number) => fitted.rooms && x < ladder.east && z >= ladder.top && z <= ladder.bottom && x > ladder.west

// The height on a ladder under a point, if there is one near the last height.
function climbLadder(z: number, y: number) {
  for (const n of atticFrom) {
    const at = floorY(n) + (ladder.bottom - z) / (ladder.bottom - ladder.top) * (floorY(n + 1) - floorY(n))
    if (Math.abs(at - y) < .52) return at
  }
}

export function buildingRoute(x: number, z: number, r: number, y: number) {
  if (!inLot(x, z)) return false
  const n = levelAt(y)
  if (onLadder(x, z) && climbLadder(z, y) !== undefined)
    return x > ladder.west + r - .1 && x < ladder.east - r + .1
  if (onFlights(x, z, y)) {
    if (x < stair.west + r || z < inner.north + r || z > stair.south - r) return false
    if (x > stair.turn - r && Math.abs(z - stair.mid) < .05 + r) return false
    return climb(x, z, y) !== undefined
  }
  if (n < 0) return false
  if (n > 0 && n < top && toilets.some(t => toiletWalls(t).some(([a, b, c, d]) => x > a - r && x < b + r && z > c - r && z < d + r))) return false
  if (n === 0) {
    // In from the lane to the foot of the stair, or into one of the open rooms.
    if (z < stair.south) return x >= stair.entry && z > inner.north + r && z < stair.south - r
    if (street.some(p => [...p.room.walls ?? [], ...p.room.blocks ?? []].some(([a, b, c, d]) =>
      x > p.x + a - r && x < p.x + b + r && z > p.z + c - r && z < p.z + d + r) ||
      (p.room.posts ?? []).some(([px, pz, pr]) => Math.hypot(x - p.x - px, z - p.z - pz) < pr + r))) return false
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
  const rooms = floorPlan(n)
  // The plain floor: anywhere inside the outer walls, clear of the stair's walls.
  if (!fitted.rooms) return landing || stairway || (x > inner.west + r && x < inner.east - r && z < inner.south - r &&
    z > inner.north + r && !(x > stair.west - .12 - r && z < stair.south + .12 + r))
  return landing || stairway || rooms.some(p => {
    const a = rect(p)
    if (x > a.west + r && x < a.east - r && z > a.north + r && z < a.south - r) {
      if ([...p.room.walls ?? [], ...p.blocks ?? []].some(([a, b, c, d]) => x > p.x + a - r && x < p.x + b + r && z > p.z + c - r && z < p.z + d + r)) return false
      // The hole the ladder comes up through.
      if (furniture(n).some(([, fx, fz, , w, d]) => w && Math.abs(x - fx) < w / 2 + r && Math.abs(z - fz) < d / 2 + r)) return false
      return !(atticFrom.includes(n - 1) && x < ladder.east + r && x > ladder.west && z > ladder.top && z < ladder.bottom + r)
    }
    if (p.wall === 'closed' || p.shut || !p.room.door) return false
    const door = doorway(p)
    // An open side is passable along its whole length.
    const [w, e, c, d] = p.wall === 'none' ? doorWall(p) : [door.west, door.east, door.north, door.south]
    return door.along === 'x' ? x > w + r && x < e - r && z >= c - r && z <= d + r
      : z > c + r && z < d - r && x >= w - r && x <= e + r
  })
}

export function buildingElevation(x: number, z: number, y: number) {
  if (onLadder(x, z)) { const at = climbLadder(z, y); if (at !== undefined) return at }
  if (onFlights(x, z, y)) return climb(x, z, y) ?? y
  const n = levelAt(y)
  return n < 0 ? y : floorY(n)
}

export function buildingCeiling(x: number, z: number, y: number) {
  if (x > inner.east) return Infinity
  if (onFlights(x, z, y) || (onLadder(x, z) && climbLadder(z, y) !== undefined)) return buildingElevation(x, z, y) + 2.35
  const n = levelAt(y)
  return n === top ? Infinity : floorY(n + 1) - .2
}

export function buildingPlace(x: number, z: number, y: number) {
  const n = levelAt(y)
  if (onFlights(x, z, y) || n < 0) return 'Stairwell'
  if (n === top) return 'Rooftop'
  const inside = (n ? floorPlan(n) : street).find(p => { const a = rect(p); return x > a.west && x < a.east && z > a.north && z < a.south })
  if (n && n < top && !fitted.rooms) return n + ' / F'
  if (n) return inside ? inside.name + ', ' + n + ' / F' : n + ' / F'
  return z < stair.south ? 'Stairwell' : inside?.name ?? 'Ground floor'
}
