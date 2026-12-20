import { tag } from '../../../../engine/tag'
import * as T from 'three'
import { box } from '../../../../engine/objects'
import { crossings, halfWidth, laneStart, laneEnd } from './map'
import { roof } from './upper/ascent'
import { wingOn } from '../wing-on/build'
import { lot, shell } from '../wing-on/plan'
import { core, firstY, nextFlight } from './upper/plan'

const rise = nextFlight.steps * nextFlight.rise

// The upper floors behind the lane walls. Buildings touched each other, so only the alley slot shows sky.
// Heights are not recorded per building. The cross sections give ten to fourteen storeys; the values are inferred.
const storey = 2.74, base = 3.47
type Block = [west: number, east: number, north: number, south: number, floors: number, base?: number]

export function massing(g: T.Group, wall: T.Material) {
  const [south, north] = crossings
  const sn = laneStart + halfWidth, ns = laneEnd - halfWidth, ne = laneEnd + halfWidth
  const blocks: Block[] = [
    // East of the lane, lot by lot up to South Street.
    [1.66, 8.9, ns, -13.2, 12], [1.66, 8.9, -13.2, -7.4, 14], [1.66, 8.9, -7.4, -1.3, 11], [1.66, 8.9, -1.3, 4.6, 13], [1.66, 8.9, 4.6, sn, 12],
    // West of the lane, clear of the stair, the flats and the roof (z -6 to 3.6).
    // Lot 9-11, north of the Wing On flats, is built by wing-on.
    [south.west - .2, -1.66, 3.7, laneStart - halfWidth, 12],
    [-2.3, -1.66, -6.2, -5.49, 12], [-2.3, -1.66, .03, 3.7, 12],
    // The street face above the door, outside the stair shaft.
    [-1.744, -1.66, -5.486, .026, 10, firstY + rise],
    // Built over both side lanes and behind their far ends.
    [north.west - .206, -1.654, ns - .006, lot.north - shell - .006, 12, 3.2], [south.west - .206, -1.654, laneStart - halfWidth - .006, sn + .006, 11, 3.2],
    // Over the Wing On flats, which stop at the fifth floor up.
    [core.west, -2.294, -6.196, -5.486, 6, firstY + 5 * rise], [core.west, -2.294, .026, 3.696, 6, firstY + 5 * rise],
    // Under the Wing On roof.
    [roof.west, roof.east, roof.north, roof.south, (roof.y - .23 - firstY - 5 * rise) / storey, firstY + 5 * rise],
    // Behind the standpipe.
    [south.west - .2, 1.66, sn + .24, sn + 4, 13],
  ]
  wingOn(g)
  const glass = new T.MeshLambertMaterial({ color: '#1d272c' }), lit = new T.MeshBasicMaterial({ color: '#6d6650' })
  for (const [i, [west, east, from, to, floors, bottom = base]] of blocks.entries()) {
    const height = floors * storey, low = bottom === base ? base + (i % 3) * .004 : bottom
    tag(box(g, [(west + east) / 2, low + height / 2, (from + to) / 2], [east - west, height, to - from], wall), 'lane-upper-block')
    // Barred windows on the face turned to the lane.
    if (Math.abs(west - 1.66) > .01 && Math.abs(east + 1.66) > .01) continue
    const face = west > 0 ? west - .012 : east + .012
    for (let level = 1; level < floors; level++)
      for (let z = from + .9, k = 0; z < to - .6; z += 1.9, k++)
        tag(box(g, [face, low + level * storey + 1.2, z], [.02, 1.15, .95], (level * 5 + k * 3 + i) % 13 ? glass : lit),
          (level * 5 + k * 3 + i) % 13 ? 'lane-upper-block-window' : 'lane-lit-window')
  }
}
