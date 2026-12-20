import { bays, corridor, door, floors, floorY, lot, middle, names, stair, top, wet } from './plan'

// Footprints of furniture, filled in by the builder so that what is drawn is what blocks.
export const solids: [number, number, number, number][][] = Array.from({ length: top + 1 }, () => [])

const inside = (x: number, z: number, r: number, [a, b, c, d]: [number, number, number, number]) =>
  x > a - r && x < b + r && z > c - r && z < d + r

export function levelAt(y: number) {
  for (let n = 0; n <= top; n++) if (Math.abs(y - floorY(n)) < .3) return n
  return -1
}

// The height of the stair under a point, choosing the turn nearest the last height.
function climb(x: number, z: number, y: number) {
  for (let n = 0; n < top; n++) {
    const h = floorY(n + 1) - floorY(n), rise = h / 16
    let at: number
    if (x < stair.turn) at = floorY(n) + h / 2
    else {
      const south = z > stair.divide
      const t = (south ? stair.landing - x : x - stair.turn) / stair.tread
      at = floorY(n) + (south ? 0 : h / 2) + Math.max(0, Math.min(8, 2 * t, t + .5)) * rise
    }
    if (Math.abs(at - y) < .52) return at
  }
}

function inRoom(n: number, x: number, z: number, r: number) {
  for (const [, from, to] of floors[n]) {
    const north = bays[from][0] + .06, south = bays[to][1] - .06
    // The way in from the corridor, and into each bay's wet cubicle.
    if (Math.abs(x - corridor) < .08 + r && Math.abs(z - middle(from)) < .45 - r) return true
    if (z <= north + r || z >= south - r) continue
    if (x > wet + .03 + r && x < corridor - .05 - r) return true
    if (x > lot.west + r && x < wet - .03 - r) {
      for (let b = from; b <= to; b++) if (z > bays[b][0] + .06 + r && z < bays[b][1] - .06 - r) return true
    }
    for (let b = from; b <= to; b++) if (Math.abs(x - wet) < .06 + r && Math.abs(z - middle(b)) < .36 - r) return true
  }
  return false
}

export function wingRoute(x: number, z: number, r: number, y: number) {
  if (x > -1.05 || z > lot.south || z < lot.north) return false
  // The street door.
  if (x > lot.east - r) return y < .2 && x < -1.05 && z > door.from + r && z < door.to - r
  if (z > lot.south - r) return false
  if (x < stair.landing && z > stair.inner) {
    if (x < stair.west + r || z < stair.inner + .06 + r) return false
    if (x > stair.turn - r && Math.abs(z - stair.divide) < .05 + r) return false
    return climb(x, z, y) !== undefined
  }
  const n = levelAt(y)
  if (n < 0) return false
  if (n === top) return roofWalk(x, z, r) && !solids[top].some(s => inside(x, z, r, s))
  // The landing and the corridor along the lane.
  if (z > stair.inner || x > corridor + .05 + r) return z > lot.north + r
  return inRoom(n, x, z, r) && !solids[n].some(s => inside(x, z, r, s))
}

function roofWalk(x: number, z: number, r: number) {
  // Open deck inside the parapet; the stair comes up in the south corner.
  if (z > stair.inner - r && z <= stair.inner + .06 + r && x < stair.landing + r) return false
  if (z > stair.inner) return x >= stair.landing && x < lot.east - r && z < lot.south - r
  return x > lot.west + r && x < lot.east - r && z > lot.north + r
}

export function wingElevation(x: number, z: number, y: number) {
  if (x < stair.landing && z > stair.inner) return climb(x, z, y) ?? y
  const n = levelAt(y)
  return n < 0 ? y : floorY(n)
}

export function wingCeiling(x: number, z: number, y: number) {
  const n = levelAt(y)
  if (n === top) return Infinity
  if (x < stair.landing && z > stair.inner) return wingElevation(x, z, y) + 2.35
  if (x > lot.east) return 2.3
  return floorY(n + 1) - .2
}

export function wingPlace(x: number, z: number, y: number) {
  const n = levelAt(y)
  if (n === top) return 'Kwong Wing rooftop'
  if (x < stair.landing && z > stair.inner) return 'Stairwell'
  const floor = n ? n + ' / F' : 'Ground floor'
  if (x > corridor) return floor
  const unit = floors[n]?.find(([, from, to]) => z >= bays[from][0] && z <= bays[to][1])
  return unit ? names[unit[0]] + ' ' + floor : floor
}
