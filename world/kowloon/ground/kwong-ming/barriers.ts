import { tag, about } from '../../../../engine/tag'
import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { rubbishPile } from '../../../../components/props/rubbish'
import { sack } from '../../../../components/props/sack'
import { foldGate } from './fold-gate'
import { crossings, halfWidth } from '../../survey/map'

// What shuts the west lanes: a locked folding gate to the south and a stack of junk to the north.
export function barriers(g: T.Group) {
  const [south, north] = crossings
  const gate = new T.Group()
  // foldGate draws on the wall plane x = -1.43, so shift it out to the barrier line.
  gate.position.x = south.stop + 1.43 - .04
  foldGate(gate, -1, south.at.z, 2.35, 2 * halfWidth, 0)
  g.add(tag(gate, 'lane-west-gate'))

  const z = north.at.z, x = north.stop - .42
  const heap = rubbishPile(2 * halfWidth - .1, .75, random(77), 'household')
  heap.position.set(north.stop - .78, 0, z)
  g.add(tag(heap, 'lane-junk-heap'))
  const crates = g.children.length
  // Crates, drums and planks stacked above head height across the back of the heap.
  for (const [dz, y, w, h, turn, colour] of [
    [-.78, .3, .62, .6, .08, '#6b5436'], [-.1, .28, .66, .56, -.12, '#59472f'], [.72, .33, .6, .66, .05, '#74603f'],
    [-.62, .84, .56, .48, -.18, '#4e5a52'], [.08, .8, .5, .46, .2, '#7a6446'], [-.3, 1.3, .52, .42, .1, '#63503a'],
  ] as const) {
    const crate = box(g, [x - .1, y, z + dz], [.5, h, w], colour)
    crate.rotation.y = turn
    for (const s of [-1, 1]) box(g, [x + .16, y + s * h * .36, z + dz], [.03, .05, w + .02], '#3b2f21').rotation.y = turn
  }
  for (const part of g.children.slice(crates)) tag(part, 'lane-junk-crates')
  for (const [dz, y] of [[.66, .66], [.74, 1.32]]) about(g, 'lane-junk-drums', () => rod(g, [x - .1, y, z + dz], [x - .1, y + .62, z + dz], .22, '#4a5560', 14))
  const poles = g.children.length
  rod(g, [x + .12, .1, z - 1.02], [x - .28, 2.1, z - .5], .03, '#5d4a30')
  rod(g, [x + .05, .1, z + .25], [x - .3, 2.25, z + .9], .024, '#6a563a')
  rod(g, [x - .15, 1.62, z - .95], [x - .15, 1.7, z + .95], .02, '#3f3a32')
  for (const part of g.children.slice(poles)) tag(part, 'lane-junk-poles')
  about(g, 'lane-sack', () => sack(g, [x + .2, .24, z + .62], [.5, .46, .42], [.1, .3, -.12], 5))
}
