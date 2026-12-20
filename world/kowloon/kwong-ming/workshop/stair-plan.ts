import { inCommonToilet } from './plan'
import { homeY,homeCeiling,loftCeiling,loftY } from './upper/plan'
import { inAnnex,ladder,loftOpen,loftHeight,gateStrip } from './upper/loft-plan'
import { hasSharedToilet, corridorEdge, residentialRoute, householdFloor, pitch, rowEnd } from './upper/households'
import {
  firstCeiling,
  firstY,
  inUpperHall,
  inUpperRoom,
  nextFlight,
  secondCeiling,
} from './upper/plan'

import { upperRoute, ascentY, onRoof } from './upper/ascent'
import { inWing, stair as wing } from '../wing-on/plan'
import { wingRoute, wingElevation, wingCeiling } from '../wing-on/walk'
import { hall, secondY } from './upper/plan'

export const steps = 16
export const rise = 0.18
export const tread = 0.255
export const start = 1.78
export const landing = 7.42
export const lowerSteps = 7
export const bend = start + lowerSteps * tread
export const divider = bend + 1.13
export const spine = .16
export const secondTop = hall[0] - (steps - lowerSteps) * tread
export const rear = secondTop - 1.36

export const inset = .43

export function firstStair(x: number, z: number, r: number) {
  if (x <= -landing - r || x >= -.95 || z >= hall[1] - r || z <= rear + r) return false
  if (x > -divider && z >= hall[1]-inset-r) return false
  if (x >= -bend-r && z <= hall[0]+inset+r) return false
  if (z <= hall[0] + r && (x >= -bend - r || x <= -landing + r)) return false
  if (z >= secondTop - r && x >= -divider - spine - r && x <= -divider + r) return false
  return true
}

export const center = -1.1
export const near = hall[1] - inset

export function inStair(x: number, z: number, r: number, at?: number) {
  if (inWing(x,z)) return wingRoute(x,z,r,at ?? 0)
  const y = at ?? (x < nextFlight.end ? secondY : firstY)
  if(x>nextFlight.start && x<nextFlight.start+r && z<hall[0]+r)return false
  if (x <= nextFlight.start) return upperRoute(x,z,r,y)
  if (x < rowEnd && residentialRoute(x,z,r,y)) return true
  if (inAnnex(x,z) && (ladder(x,z) || y>homeY+.52)) return loftOpen(x,z,r,y)
  if (hasSharedToilet(y) && x>=rowEnd-r)
    return inCommonToilet(x-rowEnd,z+1.1,r)
  if (gateStrip(x,z,r,y)) return true
  if (y > homeY+.5) return false
  if (Math.abs(y-homeY)<.53) return inUpperRoom(x,z,r) && z<hall[0]+.45
  if (y > firstY+.3) return false
  if (x > -landing + r) return firstStair(x, z, r)
  return z<corridorEdge-r && inUpperHall(x, z, r)
}

export function elevation(x: number, z: number, at?: number) {
  if (inWing(x,z)) return wingElevation(x,z,at ?? 0)
  const y = at ?? (x < nextFlight.end ? secondY : firstY)
  if (x <= nextFlight.start) return upperRoute(x,z,0,y) ? ascentY(x,z,y) : 0
  if (x < rowEnd && residentialRoute(x,z,0,y)) return firstY + householdFloor(y)*pitch
  if (gateStrip(x,z,0,y)) return loftY
  if (inAnnex(x,z) && y>=homeY-.1) return loftHeight(x,z,y)
  if (hasSharedToilet(y) && inCommonToilet(x-rowEnd,z+1.1,0)) return firstY+householdFloor(y)*pitch
  if (Math.abs(y-homeY)<.53 && inStair(x,z,0,y)) return homeY
  if (!inStair(x, z, 0,y)) return 0
  if (x >= -divider) {
    const lower = slopeRise((-x - start) / tread, lowerSteps, rise)
    return lower + slopeRise((hall[0] - z) / tread, steps - lowerSteps, rise)
  }
  return firstY
}

function slopeRise(treads: number, count: number, height: number) {
  return height * Math.min(count, Math.max(0, Math.min(treads * 2, treads + 0.5)))
}

export function isClimbing(x: number, z: number) {
  if (inWing(x,z)) return x < wing.landing && x > wing.turn && z > wing.inner
  if (x <= nextFlight.start) return x >= nextFlight.end && z < hall[0] && z > hall[0] - nextFlight.tread * nextFlight.steps / 2
  if (x > -landing) return firstStair(x, z, 0) && x < -start && x > -divider && z > secondTop
  return false
}

export function ceilingAt(x: number, z: number, y = firstY) {
  if (inWing(x,z)) return wingCeiling(x,z,y)
  if (x < rowEnd && y>loftCeiling && residentialRoute(x,z,0,y)) return firstCeiling + householdFloor(y)*pitch
  if (inAnnex(x,z)) {
    if (ladder(x,z) || y>homeY+.6) return loftCeiling
    if (z< -4.44) return homeY+2.14
  }
  if (Math.abs(y-homeY)<.53 && x>nextFlight.start) return homeCeiling
  if (x <= nextFlight.start && !upperRoute(x,z,0,y)) return Infinity
  if (x < nextFlight.end) return onRoof(y) ? Infinity : secondCeiling
  if (x <= nextFlight.start) return ascentY(x,z,y) + 2.38
  if (hasSharedToilet(y) && inCommonToilet(x-rowEnd,z+1.1,0)) return firstCeiling+householdFloor(y)*pitch
  if (x < rowEnd && residentialRoute(x,z,0,y)) return firstCeiling + householdFloor(y)*pitch
  if (!inStair(x, z, 0)) return Infinity
  if (x > -1.5) return Infinity
  if (x >= -1.7) return 2.645
  if (x > -landing) return firstCeiling
  return x > nextFlight.start ? firstCeiling : secondCeiling
}
