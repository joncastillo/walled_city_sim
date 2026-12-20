import { stairMosaic } from './lane-floor'
import { stairLanding } from '../../../../components/props/ground'
import { placed, lightLanding } from './ground-pieces'
import { about, tag } from '../../../../engine/tag'
import * as T from 'three'
import { box } from '../../../../engine/objects'
import { wallFinish } from '../../../../materials/wall-finish'
import { upper } from './upper'
import { firstCeiling, firstY, hall, nextFlight } from './upper/plan'
import { inset, center, near, landing } from './stair-plan'

export function stair(g: T.Group, scene: T.Scene) {
  const first = g.children.length
  const concrete = wallFinish('cement', 73),
    lime = wallFinish('stairs', 16, '#c6bba8', .6)
  const [north, south] = hall
  const far = north + inset
  const west = nextFlight.start
  // The street door leads along a passage to the foot of the one stair, which climbs from here to the roof.
  tag(box(g, [(west - 1.5) / 2, -.1, center], [-1.5 - west, .2, south - north], concrete), 'home-stair-landing')
  for (const [z, side] of [[north, -1], [south, 1]]) box(g, [(west - 1.7) / 2, 1.33, z + side * .07], [-1.7 - west, 2.66, .14], lime)
  box(g, [(west - 1.7) / 2, 2.655, center], [-1.7 - west, .02, south - north], lime)
  if (placed) {
    // The studied mosaic landing, flat on the floor with its grooved edge to the street.
    const landing = stairLanding(1.02, .66, .01, false)
    landing.position.set(-1.07, -.002, center)
    landing.rotation.y = Math.PI
    lightLanding(landing)
    g.add(tag(landing, 'lane-stair-mosaic'))
  } else g.add(tag(stairMosaic(), 'lane-stair-mosaic'))
  for(const side of [-1,1]){
    const edge=side<0 ? far : near
    box(g,[-1.405,1.32,edge+side*.07],[.59,2.64,.14],lime)
    box(g,[-1.04,1.32,edge+side*inset/2],[.14,2.64,inset],lime)
  }
  box(g,[-1.04,2.985,center],[.14,.69,south-north],lime)
  box(g,[-1.405,2.71,center],[.59,.14,south-north],lime)
  box(g, [-1.6, 4.3875, center], [.2, 3.215, 2], lime)
  // The first floor corridor ends here.
  box(g, [-landing + .07, (firstY + firstCeiling) / 2, center], [.14, firstCeiling - firstY + .16, south - north], lime)

  const shellEnd = g.children.length
  upper(g, scene, -landing, concrete)
  // Walls and ceilings of this flight, which no name above covers.
  for (const part of g.children.slice(first, shellEnd)) part.userData.doc ??= 'home-stair-walls'
}
