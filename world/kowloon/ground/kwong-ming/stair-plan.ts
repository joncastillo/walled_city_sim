import { inCommonToilet } from './plan'
import { homeY,homeCeiling,loftCeiling,loftY } from './upper/plan'
import { inAnnex,ladder,loftOpen,loftHeight,gateStrip } from './upper/loft-plan'
import { hasSharedToilet, corridorEdge, residentialRoute, householdFloor, pitch, rowEnd } from './upper/households'
import { core, firstCeiling, firstY, hallEnd, inUpperHall, inUpperRoom, nextFlight, secondCeiling, toiletX } from './upper/plan'

import { upperRoute, ascentY, onRoof } from './upper/ascent'
import { inWing, stair as wing } from '../../buildings/kwong-wing/plan'
import { wingRoute, wingElevation, wingCeiling } from '../../buildings/kwong-wing/walk'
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

export const center = -1.1
export const near = hall[1] - inset

const onCore = (x: number) => x >= core.west && x <= core.east

export function inStair(x: number, z: number, r: number, at?: number): boolean {
  if (inWing(x,z)) return wingRoute(x,z,r,at ?? 0)
  const y = at ?? (x < nextFlight.start ? secondY : x > rowEnd ? 0 : firstY)
  const corridor = z > hall[0]+r && z < hall[1]-r
  // Just inside the street door.
  if (y < .4 && x > core.east) return x < -.95 && corridor
  if (onCore(x) || onRoof(y)) return upperRoute(x,z,r,y)
  if (x > core.east) return false
  const second = Math.abs(y-secondY) < .3
  if (x < nextFlight.start) return second && x > hallEnd+r && (corridor || inUpperRoom(x,z,r))
  if (!second && x < nextFlight.start+r) return false
  if (x < rowEnd && residentialRoute(x,z,r,y)) return true
  if (inAnnex(x,z) && (ladder(x,z) || y>homeY+.52)) return loftOpen(x,z,r,y)
  if (x >= rowEnd-r && Math.abs(y-firstY-householdFloor(y)*pitch) < .24 &&
    (corridor || (hasSharedToilet(y) && inCommonToilet(hall[0]-z,(x-toiletX)/.85,r)))) return true
  if (gateStrip(x,z,r,y)) return true
  if (y > homeY+.5) return false
  if (Math.abs(y-homeY)<.53) return inUpperRoom(x,z,r) && z<hall[0]+.45
  if (y > firstY+.3 || x > rowEnd-r) return false
  return z<corridorEdge-r && inUpperHall(x, z, r)
}

export function elevation(x: number, z: number, at?: number) {
  if (inWing(x,z)) return wingElevation(x,z,at ?? 0)
  const y = at ?? (x < nextFlight.start ? secondY : x > rowEnd ? 0 : firstY)
  if (y < .4 && x > core.east) return 0
  if (onCore(x) || onRoof(y)) return upperRoute(x,z,0,y) ? ascentY(x,z,y) : 0
  if (x < nextFlight.start) return inStair(x,z,0,y) ? secondY : 0
  if (x < rowEnd && residentialRoute(x,z,0,y)) return firstY + householdFloor(y)*pitch
  if (gateStrip(x,z,0,y)) return loftY
  if (inAnnex(x,z) && y>=homeY-.1) return loftHeight(x,z,y)
  if (!inStair(x,z,0,y)) return 0
  return Math.abs(y-homeY)<.53 ? homeY : firstY + householdFloor(y)*pitch
}

export function isClimbing(x: number, z: number) {
  if (inWing(x,z)) return x > wing.landing && x < wing.turn && z > wing.inner
  return onCore(x) && z < hall[0] && z > hall[0] - nextFlight.tread * nextFlight.steps / 2
}

export function ceilingAt(x: number, z: number, y = firstY) {
  if (inWing(x,z)) return wingCeiling(x,z,y)
  if (y < .4 && x > core.east) return x < -.95 && x <= -1.5 && z > hall[0] && z < hall[1] ? 2.645 : Infinity
  if (onCore(x) || onRoof(y)) return upperRoute(x,z,0,y) && !onRoof(y) ? ascentY(x,z,y) + 2.38 : Infinity
  if (x < nextFlight.start) return secondCeiling
  if (x < rowEnd && y>loftCeiling && residentialRoute(x,z,0,y)) return firstCeiling + householdFloor(y)*pitch
  if (inAnnex(x,z)) {
    if (ladder(x,z) || y>homeY+.6) return loftCeiling
    if (z< -4.44) return homeY+2.14
  }
  if (Math.abs(y-homeY)<.53) return homeCeiling
  if (inStair(x,z,0,y)) return firstCeiling + householdFloor(y)*pitch
  return Infinity
}
