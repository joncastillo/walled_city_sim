import { firstFloorSoffits, stepDepth } from './soffit'
import { flightTiles } from './flight-tiles'
import { landingFloor } from './landing-floor'
import { stringers } from '../../extension'
import { reclaimed } from '../../../../../../materials/reclaimed'
import { rod } from '../../../../../../../engine/objects'
import { about } from '../../../../../../../engine/tag'
import { entryGoing, floorY, lot, stair, top } from '../../plan'
import { concreteFlight, landingRails, entranceRail } from './entry-stair'
import type { WingKit } from '../../kit'

export function flights(kit: WingKit, n: number) {
  const { g, concrete, soffit, iron, span, tileStep } = kit
  const low = floorY(n), h = floorY(n + 1) - low, rise = h / 16
  const patched = n === top - 1
  if (!n) {
    for (let i = 0; i < 16; i++) {
      const b = stair.foot - i * entryGoing
      tileStep(span(b - entryGoing, b, stair.divide + .05, lot.south, Math.max(0, (i + 1) * rise - .24), (i + 1) * rise, concrete), 1, i, true)
    }
    entranceRail(g)
    return
  }
  const finishUp = n === 1 ? flightTiles(true, rise) : undefined
  const finishReturn = n === 1 ? flightTiles(false, rise) : undefined
  for (let i = 0; i < 8; i++) {
    const a = stair.landing + i * stair.tread
    const level = low + (i + 1) * rise, tread = patched ? .055 : stepDepth
    const upStep = span(a, a + stair.tread, stair.inner + .06, stair.divide - .05, level - tread, level, patched ? reclaimed(i) : concrete)
    if (n === 1) tileStep(upStep, -1, i)
    finishUp?.(upStep, i)
    const b = stair.turn - (i + 1) * stair.tread, at = low + h / 2 + (i + 1) * rise
    const backStep = span(b, b + stair.tread, stair.divide + .05, lot.south, at - tread, at, patched ? reclaimed(i + 1) : concrete)
    if (n === 1) tileStep(backStep, 1, i)
    finishReturn?.(backStep, i)
  }
  if (patched) stringers(g, low, h, iron)
  else if (n === 1) firstFloorSoffits(g, low, h, soffit)
  else concreteFlight(g, low, h, concrete)
  const half = span(stair.turn, stair.end, stair.inner + .06, lot.south, low + h / 2 - .18, low + h / 2, patched ? reclaimed(1) : concrete)
  if (n === 1) landingFloor(half, tileStep, true)
  about(g, 'wing-stair', () => {
    landingRails(g, low, h, n === 1, patched)
    for (const i of [0, 3, 7]) {
      const x = stair.landing + (i + .5) * stair.tread
      const up = stair.divide - .08, down = stair.divide + .08
      if (n !== 1) {
        rod(g, [x, low + (i + 1) * rise, up], [x, low + .9 + (i + .5) * rise, up], .018, iron, 8)
      }
      if (n !== 1) rod(g, [x, low + h - i * rise, down], [x, low + h + .9 - (i + .5) * rise, down], .018, iron, 8)
    }
  })
}
