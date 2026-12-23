import { tag, about } from '../../../../engine/tag'
import * as T from 'three'
import { carton } from '../../../../components/props/carton'
import { slatCrate } from '../../../../components/props/slat-crate'
import { box, paint, random, rod } from '../../../../engine/objects'
import { bag, rubbishPile } from '../../../../components/props/rubbish'
import { bambooPole } from '../../../../components/props/bamboo-pole'
import { oilDrum } from '../../../../components/props/oil-drum'
import { sack } from '../../../../components/props/sack'
import { foldGate } from './fold-gate'
import { crossings, halfWidth } from '../../survey/map'

// An open wicker basket, stood or tipped on the heap.
function cane(g: T.Group, at: [number, number, number], radius: number, height: number) {
  const made = new T.Group()
  made.position.set(...at)
  g.add(made)
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2
    rod(made, [Math.cos(a) * radius * .7, 0, Math.sin(a) * radius * .7], [Math.cos(a) * radius, height, Math.sin(a) * radius], .005, i % 2 ? '#8f6d36' : '#a5874c', 6)
  }
  for (let k = 0; k < 6; k++) {
    const hoop = new T.Mesh(new T.TorusGeometry(radius * (.7 + .06 * k), .0065, 5, 32), paint(k % 2 ? '#7d5d2e' : '#9a7a40'))
    hoop.rotation.x = Math.PI / 2
    hoop.position.y = height * k / 5
    made.add(hoop)
  }
  const floor = new T.Mesh(new T.CircleGeometry(radius * .72, 24).rotateX(Math.PI / 2), paint('#6f5228'))
  made.add(floor)
  return made
}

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
  // The part of the tip seen past the wall: tied bags banked against the sack, a split basket, tins and card.
  const spill = g.children.length
  for (const [kind, tint, at, size, turn] of [
    ['bag-0', '#262528', [-1.66, .08, -18.95], [1, 1.1, .8], .4], ['bag-2', '#8a3326', [-1.45, .05, -19.0], [.8, .75, .75], 2.2],
    ['bag-1', '#3f5a80', [-1.86, .24, -18.98], [1.1, .9, .8], 4.1], ['bag-0', '#2b2a2c', [-1.4, .04, -18.8], [.65, .6, .7], 1.2],
  ] as const) {
    const full = bag(g, kind, tint)
    full.position.set(at[0], at[1], at[2]); full.scale.set(size[0], size[1], size[2]); full.rotation.set(.12, turn, -.1)
  }
  // Tipped on its side against the bags.
  const split = cane(g, [-1.3, .12, -19.02], .13, .18)
  split.rotation.set(.2, .5, -1.45)
  for (const [x, z, a, tone] of [[-1.3, -18.66, .5, '#8f2a20'], [-1.22, -18.93, 2.4, '#b9bcb6'], [-1.36, -19.06, 1.1, '#2f5c44']] as const) {
    const d: [number, number] = [Math.cos(a) * .055, Math.sin(a) * .055]
    rod(g, [x - d[0], .034, z - d[1]], [x + d[0], .034, z + d[1]], .033, tone, 14)
    for (const s of [-1, 1]) rod(g, [x + s * d[0], .034, z + s * d[1]], [x + s * d[0] * 1.14, .034, z + s * d[1] * 1.14], .03, '#8d8f88', 14)
  }
  for (const [x, z, w, h, turn] of [[-1.3, -18.82, .26, .2, .4], [-1.48, -18.66, .2, .3, -.7]] as const) {
    const card = box(g, [x, .012, z], [w, .01, h], '#9a7d55')
    card.rotation.y = turn
  }
  // Two stove-wood offcuts and a length of bamboo leaning in the corner.
  rod(g, [-1.52, .02, -19.09], [-1.7, 1.25, -19.1], .022, '#9b8350', 10)
  for (const t of [.3, .62]) rod(g, [-1.52 - .18 * t - .002, .02 + 1.23 * t, -19.09], [-1.52 - .18 * t - .005, .04 + 1.23 * t, -19.09], .026, '#6d5a30', 10)
  for (const part of g.children.slice(spill)) tag(part, 'lane-junk-heap')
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
  bambooPole(g, [x + .12, .02, z + 1.02], [x - .28, 2.1, z + .5], .03, { seed: 3, lash: [.78] })
  bambooPole(g, [x + .42, .02, z - .98], [x - .1, 2.3, z - 1.07], .028, { seed: 4, lash: [.71] })
  bambooPole(g, [x + .3, .02, z - 1.04], [x - .2, 1.95, z - 1.09], .022, { seed: 6 })
  bambooPole(g, [x - .15, 1.62, z - .95], [x - .15, 1.7, z + .95], .022, { seed: 5, lash: [.06, .9] })
  for (const part of g.children.slice(poles)) tag(part, 'lane-junk-poles')
  about(g, 'lane-sack', () => sack(g, [x + .2, .24, z - .62], [.5, .46, .42], [.1, -.3, -.12], 5))
}
