import {
  extension, slabEnd, firstCeiling,
  firstY,
  inUpperHall,
  inUpperRoom,
  nextFlight,
  secondCeiling,
} from './upper/plan'

import { upperRoute, ascentY, flights, roof } from './upper/ascent'
import { hallEnd } from './upper/plan'

export const steps = 16
export const rise = 0.18
export const tread = 0.255
export const start = 1.78
export const top = start + steps * tread
export const landing = top + 1.56
export const center = -1.1

export function inStair(x: number, z: number, r: number) {
  return x < -0.95 && (upperRoute(x,z,r) || inUpperHall(x, z, r) || inUpperRoom(x, z, r))
}

export function elevation(x: number, z: number) {
  if (!inStair(x, z, 0)) return 0
  if (x <= hallEnd) return ascentY(x)
  if (x > nextFlight.start) return slopeRise((-x - start) / tread, steps, rise)
  return firstY + slopeRise((nextFlight.start - x) / nextFlight.tread, nextFlight.steps, nextFlight.rise)
}

function slopeRise(treads: number, count: number, height: number) {
  return height * Math.min(count, Math.max(0, Math.min(treads * 2, treads + 0.5)))
}

export function isClimbing(x: number, z: number) {
  if (x < hallEnd) return upperRoute(x,z,0) && flights.some(f => x < f.start && x > f.end)
  if (!inUpperHall(x, z, 0)) return false
  return (x < -start && x > -top) || (x < nextFlight.start && x > nextFlight.end)
}

export function ceilingAt(x: number, z: number) {
  if (!inStair(x, z, 0)) return Infinity
  if (x < roof.east) return Infinity
  for (const f of flights) if (x < f.start && x >= f.landing) return f.high+2.4
  if (x > -1.5) return Infinity
  if (x >= -1.7) return 2.645
  if (x > -landing) return 5.9
  if (x < extension[1] && z > slabEnd && z < extension[3]) return secondCeiling
  return x > nextFlight.start ? firstCeiling : secondCeiling
}
