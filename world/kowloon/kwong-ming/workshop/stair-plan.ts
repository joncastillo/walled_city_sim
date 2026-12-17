import {
  extension, slabEnd, firstCeiling,
  firstY,
  inUpperHall,
  inUpperRoom,
  nextFlight,
  secondCeiling,
} from './upper/plan'

import { upperRoute, ascentY, flights, roof } from './upper/ascent'
import { hall, hallEnd } from './upper/plan'

export const steps = 16
export const rise = 0.18
export const tread = 0.255
export const start = 1.78
export const landing = 7.42
export const lowerSteps = 7
export const bend = start + lowerSteps * tread
export const divider = bend + 1.4
export const spine = .16
export const secondTop = hall[0] - (steps - lowerSteps) * tread
export const rear = secondTop - 1.36

export function firstStair(x: number, z: number, r: number) {
  if (x <= -landing - r || x >= -.95 || z >= hall[1] - r || z <= rear + r) return false
  if (z <= hall[0] + r && (x >= -bend - r || x <= -landing + r)) return false
  if (z >= secondTop - r && x >= -divider - spine - r && x <= -divider + r) return false
  return true
}

export const center = -1.1

export function inStair(x: number, z: number, r: number) {
  if (x > -landing + r) return firstStair(x, z, r)
  return upperRoute(x,z,r) || inUpperHall(x, z, r) || inUpperRoom(x, z, r)
}

export function elevation(x: number, z: number) {
  if (!inStair(x, z, 0)) return 0
  if (x <= hallEnd) return ascentY(x)
  if (x >= -divider) {
    const lower = slopeRise((-x - start) / tread, lowerSteps, rise)
    return lower + slopeRise((hall[0] - z) / tread, steps - lowerSteps, rise)
  }
  if (x > nextFlight.start) return firstY
  return firstY + slopeRise((nextFlight.start - x) / nextFlight.tread, nextFlight.steps, nextFlight.rise)
}

function slopeRise(treads: number, count: number, height: number) {
  return height * Math.min(count, Math.max(0, Math.min(treads * 2, treads + 0.5)))
}

export function isClimbing(x: number, z: number) {
  if (x < hallEnd) return upperRoute(x,z,0) && flights.some(f => x < f.start && x > f.end)
  if (x > -landing) return firstStair(x, z, 0) && x < -start && x > -divider && z > secondTop
  return inUpperHall(x, z, 0) && x < nextFlight.start && x > nextFlight.end
}

export function ceilingAt(x: number, z: number) {
  if (!inStair(x, z, 0)) return Infinity
  if (x < roof.east) return Infinity
  for (const f of flights) if (x < f.start && x >= f.landing) return f.high+2.4
  if (x > -1.5) return Infinity
  if (x >= -1.7) return 2.645
  if (x > -landing) return firstCeiling
  if (x < extension[1] && z > slabEnd && z < extension[3]) return secondCeiling
  return x > nextFlight.start ? firstCeiling : secondCeiling
}
