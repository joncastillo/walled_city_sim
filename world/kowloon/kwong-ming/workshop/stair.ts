import { stairMosaic } from './lane-floor'
import { stairLanding } from '../../../../components/props/ground'
import { placed, lightLanding } from './ground-pieces'
import { about, tag } from '../../../../engine/tag'
import { concreteSteps } from '../../../../components/architecture/concrete-step'
import * as T from 'three'
import { box, rod } from '../../../../engine/objects'
import { bareBlock } from '../../../../components/architecture/bare-block'
import { aged } from '../../../../materials/oxidation'
import { wallFinish } from '../../../../materials/wall-finish'
import { stairPaper } from './stair-paper'
import { stairRail } from './stair-rail'
import { upper } from './upper'
import { firstCeiling, hall } from './upper/plan'
import {
  inset, center, near, landing, rise, start, steps, bend, lowerSteps, divider, spine, secondTop, rear, tread,
} from './stair-plan'

export function stair(g: T.Group, scene: T.Scene) {
  const first = g.children.length
  const step = concreteSteps()
  const concrete = wallFinish('cement', 73),
    lime = wallFinish('stairs', 16, '#c6bba8', .6),
    handrail = aged('#803b25')
  const height = steps * rise
  const [north, south] = hall
  const far = north+inset
  const turnY = lowerSteps * rise
  function slab(a: number, b: number, c: number, d: number, y: number) {
    tag(box(g, [-(a+b)/2, y-.1, (c+d)/2], [b-a, .2, d-c], concrete), 'home-stair-landing')
  }
  function wall(a: number, b: number, c: number, d: number) {
    box(g, [-(a+b)/2, firstCeiling/2, (c+d)/2], [b-a, firstCeiling, d-c], lime)
  }
  slab(1.5, start, far, near, 0)
  if (placed) {
    // The studied mosaic landing, flat on the floor with its grooved edge to the street.
    const landing = stairLanding(1.02, .66, .01, false)
    landing.position.set(-1.07, -.002, center)
    landing.rotation.y = Math.PI
    lightLanding(landing)
    g.add(tag(landing, 'lane-stair-mosaic'))
  } else g.add(tag(stairMosaic(), 'lane-stair-mosaic'))
  const across = -(bend + divider) / 2
  for (let i = 0; i < lowerSteps; i++) {
    const d = start + tread * i, y = (i + 1) * rise
    about(g, 'home-stair-steps', () => { step(g,[-d,y,center],near-far,tread,.2,Math.PI/2) })
  }
  slab(bend, divider, north, near, turnY)
  stairPaper(g, -divider, turnY, center)
  for (let i = 0; i < steps - lowerSteps; i++) {
    const z = north - tread * i, y = turnY + (i + 1) * rise
    about(g, 'home-stair-steps', () => { step(g,[across,y,z],divider-bend,tread,.2) })
  }
  slab(bend, landing, rear, secondTop, height)
  slab(divider + spine, landing, secondTop, south, height)
  wall(1.7, divider, near, south)
  wall(1.7, bend, north, far)
  for(const side of [-1,1]){
    const edge=side<0 ? far : near
    box(g,[-1.405,1.32,edge+side*.07],[.59,2.64,.14],lime)
    box(g,[-1.04,1.32,edge+side*inset/2],[.14,2.64,inset],lime)
  }
  box(g,[-1.04,2.985,center],[.14,.69,south-north],lime)
  box(g,[-1.405,2.71,center],[.59,.14,south-north],lime)
  wall(1.7, landing, south, south + spine)
  wall(1.7, bend, north - spine, north)
  wall(bend - spine, bend, rear, north - spine)
  wall(divider, divider + spine, secondTop, south)
  wall(landing, landing + spine, rear, north - .14)
  wall(bend - spine, landing + spine, rear - spine, rear)
  box(g, [-(1.7+landing)/2, firstCeiling+.085, center], [landing-1.7, .17, 2], lime)
  box(g, [-(bend+landing)/2, firstCeiling+.085, (rear+north)/2], [landing-bend, .17, north-rear], lime)
  box(g, [-1.6, 4.3875, center], [.2, 3.215, 2], lime)

  // Render has fallen from the hollow blocks near the treads.
  const treadAt = (x: number) => Math.max(0, Math.ceil((-x - start) / tread)) * rise
  for (const [x, side, lift, w, h, seed] of [[-2.28, -1, .5, 1.02, .62, 3], [-3.62, 1, .42, .74, .5, 8], [-1.36, 1, .34, .42, .46, 12]]) {
    const patch = bareBlock(w, h, seed)
    patch.position.set(x, treadAt(x) + lift, side < 0 ? far + .002 : near - .002)
    if (side > 0) patch.rotation.y = Math.PI
    g.add(tag(patch, 'home-stair-bare-block'))
  }
  about(g, 'home-stair-handrail', () => { for (let i = 0; i <= lowerSteps; i++) {
    const x = -start - i*tread, y = .84 + i*rise
    if (i % 3 === 0) rod(g, [x,y,near], [x,y,near-.12], .019, handrail)
  }
  stairRail(g, -start, rise, -bend, turnY + rise, near - .12)
  rod(g, [-start,.84,near-.12], [-bend,turnY+.84,near-.12], .036, handrail)
  rod(g, [-bend,turnY+.84,near-.12], [-divider+.12,turnY+.84,near-.12], .036, handrail)
  rod(g, [-divider+.12,turnY+.84,near-.12], [-divider+.12,turnY+.84,north], .036, handrail)
  rod(g, [-divider+.12,turnY+.84,north], [-divider+.12,height+.84,secondTop], .036, handrail)
  for (const z of [center, north, north-3*tread, north-6*tread, secondTop+.1]) {
    const y = turnY + .84 + Math.max(0, north-z)*rise/tread
    rod(g, [-divider,y,z], [-divider+.12,y,z], .019, handrail)
  } })
  const gateZ = center + 0.93
  const gateStart = g.children.length
  for (let i = 0; i < 12; i++)
    box(g, [-landing + 0.067 + i * 0.099, height + 1.07, gateZ], [0.025, 2.14, 0.024], handrail)
  for (const y of [0.1, 0.92, 1.05, 1.97])
    box(g, [-landing + 0.6115, height + y, gateZ], [1.13, 0.044, 0.038], handrail)
  for (const y of [0.25, 1.78])
    rod(g, [-landing + 0.061, height + y - 0.051, gateZ], [-landing + 0.061, height + y + 0.051, gateZ],
      0.028, handrail)
  rod(g, [-landing + 1.1, height + 0.99, gateZ - 0.063],
    [-landing + 1.1, height + 0.99, gateZ + 0.009], 0.019, handrail)
  for (const part of g.children.slice(gateStart)) tag(part, 'home-stair-gate')
  const shellEnd = g.children.length
  upper(g, scene, -landing, concrete)
  // Walls and ceilings of this flight, which no name above covers.
  for (const part of g.children.slice(first, shellEnd)) part.userData.doc ??= 'home-stair-walls'
}
