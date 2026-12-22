import { checkWing } from '../../../../tools-project/check-wing'
import { applyWingLight } from '../../buildings/kwong-wing/lighting'
import { tag } from '../../../../engine/tag'
import * as T from 'three'
import { box } from '../../../../engine/objects'
import { crossings, halfWidth, laneStart, laneEnd } from '../../survey/map'
import { wingOn } from '../../buildings/kwong-wing/build'
import { footprint } from '../../buildings/kwong-wing/footprint'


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
    // Lot 3-1, north of the Wing On flats, is built by wing-on.
    [south.west - .2, -1.66, 3.7, laneStart - halfWidth, 12],
    // Built over both side lanes and behind their far ends.
    [north.west - .206, -1.654, ns - .006, footprint[0].z - .006, 12, 3.2], [south.west - .206, -1.654, laneStart - halfWidth - .006, sn + .006, 11, 3.2],
    // Behind the standpipe.
    [south.west - .2, 1.66, sn + .24, sn + 4, 13],
  ]
  const wing = wingOn(g)
  applyWingLight(wing)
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
  if (import.meta.env.DEV && new URLSearchParams(location.search).has('checkWing')) {
    try {
      checkWing(wing, g)
      document.documentElement.dataset.wingChecked = 'true'
    } catch (error) {
      document.documentElement.dataset.wingChecked = String(error)
    }
  }
}
