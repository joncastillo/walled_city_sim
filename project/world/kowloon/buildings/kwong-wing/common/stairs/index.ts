import { flightTiles } from './flight-tiles'
import { landingFloor } from './landing-floor'
import * as T from 'three'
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
  const finishUp = n === 1 ? flightTiles(true) : undefined
  const finishReturn = n === 1 ? flightTiles() : undefined
  for (let i = 0; i < 8; i++) {
    const a = stair.landing + i * stair.tread
    const level = low + (i + 1) * rise, tread = patched ? .055 : .2
    const upStep = span(a, a + stair.tread, stair.inner + .06, stair.divide - .05, level - tread, level, patched ? reclaimed(i) : concrete)
    if (n === 1) tileStep(upStep, -1, i)
    finishUp?.(upStep, i)
    const b = stair.turn - (i + 1) * stair.tread, at = low + h / 2 + (i + 1) * rise
    const backStep = span(b, b + stair.tread, stair.divide + .05, lot.south, at - tread, at, patched ? reclaimed(i + 1) : concrete)
    if (n === 1) tileStep(backStep, 1, i)
    finishReturn?.(backStep, i)
  }
  if (patched) stringers(g, low, h, iron)
  else concreteFlight(g, low, h, n===1 ? soffit : concrete)
  const half = span(stair.turn, stair.end, stair.inner + .06, lot.south, low + h / 2 - .18, low + h / 2, patched ? reclaimed(1) : concrete)
  if (n === 1) landingFloor(half, tileStep, true)
  about(g, 'wing-stair', () => {
    landingRails(g, low, h, n === 1, patched)
    // Each post starts on a tread and ends at the sloping handrail.
    const steel = iron as T.MeshStandardMaterial
    const upright = n === 1 ? steel.clone() : steel
    if (n === 1) {
      upright.roughness = .65
      upright.metalness = .24
      upright.normalScale.set(.34, .34)
    }
    for (const i of [0, 3, 7]) {
      const x = stair.landing + (i + .5) * stair.tread
      const up = stair.divide - .08, down = stair.divide + .08
      const base = low + (i + 1) * rise
      const post = rod(g, [x, base, up], [x, low + .9 + (i + .5) * rise, up], .018, upright, n === 1 ? 16 : 8)
      if (n === 1) {
        // Follow the intersection of the raking lower bar and the vertical post.
        const joint = low + .26 + (i + .5) * rise
        for (const side of [-1, 1]) {
          if ((i === 0 && side < 0) || (i === 7 && side > 0)) continue
          const ring = Array.from({ length: 12 }, (_, k) => {
            const angle = k * Math.PI / 6, z = .009 * Math.sin(angle)
            const dx = side * Math.sqrt(.018 ** 2 - z ** 2)
            const y = joint + dx * rise / stair.tread + .009 * Math.cos(angle) * Math.hypot(1, rise / stair.tread)
            return new T.Vector3(x + dx, y, up + z)
          })
          const bead = new T.TubeGeometry(new T.CatmullRomCurve3(ring, true), 12, .0024, 5, true)
          g.add(new T.Mesh(bead, upright))
        }
        const uv = post.geometry.attributes.uv
        for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) * 2.12 + i * .17, uv.getY(j) * 2.02)
        post.name = 'Landing post ' + i
        rod(g, [x, base, up], [x, base + .006, up], .029, upright, 16)
        const collar = rod(g, [x, base + .006, up], [x, base + .024, up], .022, upright, 16)
        rod(g, [x, base + .024, up], [x, base + .027, up], .02, upright, 16)
        const edge = collar.geometry.attributes.uv
        for (let j = 0; j < edge.count; j++) edge.setXY(j, edge.getX(j) * 2.2 + .18, edge.getY(j) * 3.1 + .59)
      }
      rod(g, [x, low + h - i * rise, down], [x, low + h + .9 - (i + .5) * rise, down], .018, iron, 8)
    }
  })
}
