import { tag, about } from '../../../../engine/tag'
import * as T from 'three'
import { carton } from '../../../../components/props/carton'
import { slatCrate } from '../../../../components/props/slat-crate'
import { box, random, rod } from '../../../../engine/objects'
import { rubbishPile } from '../../../../components/props/rubbish'
import { oilDrum } from '../../../../components/props/oil-drum'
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
  // Kwong Wing's wall now covers the south side of this opening, so the tall end of the stack stands to the north.
  const crates = g.children.length
  // Crates, cartons, drums and planks stacked above head height across the back of the heap.
  for (const [dz, base, w, h, turn, kind] of [
    [-.78, 0, .62, .6, .08, 'slats'], [-.1, 0, .66, .56, -.12, 'card'], [.72, 0, .6, .66, .05, 'slats'],
    [-.62, .6, .56, .48, -.18, 'card'], [.08, .56, .5, .46, .2, 'slats'], [-.3, 1.08, .52, .42, .1, 'card'],
  ] as const) {
    const seed = Math.round((dz + 2) * 10 + base * 7)
    const one = kind === 'card' ? carton(.5, h, w, seed, { dirt: 2, open: base > 1 ? .45 : 0 }) : slatCrate(.5, h, w, seed)
    one.position.set(x - .1, base, z - dz)
    one.rotation.y = -turn
    g.add(one)
  }
  for (const part of g.children.slice(crates)) tag(part, 'lane-junk-crates')
  for (const [dz, y, paint, turn, seed] of [[.66, .63, '#34465a', .4, 7], [.7, 1.25, '#5a3b2c', 2.3, 19]] as const) {
    const drum = oilDrum({ paint, seed })
    drum.position.set(x - .1, y, z - dz)
    drum.rotation.y = turn - Math.PI / 2
    g.add(tag(drum, 'lane-junk-drums'))
  }
  const poles = g.children.length
  rod(g, [x + .12, .1, z + 1.02], [x - .28, 2.1, z + .5], .03, '#5d4a30')
  rod(g, [x + .05, .1, z - .25], [x - .3, 2.25, z - .9], .024, '#6a563a')
  rod(g, [x - .15, 1.62, z - .95], [x - .15, 1.7, z + .95], .02, '#3f3a32')
  for (const part of g.children.slice(poles)) tag(part, 'lane-junk-poles')
  about(g, 'lane-sack', () => sack(g, [x + .2, .24, z - .62], [.5, .46, .42], [.1, -.3, -.12], 5))
}
