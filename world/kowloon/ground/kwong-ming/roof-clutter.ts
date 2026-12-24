import * as T from 'three'
import { random } from '../../../../engine/objects'
import { basket, puddle, scrap, wad } from '../../../../components/props/ground'
import { bag } from '../../../../components/props/rubbish'
import { tag } from '../../../../engine/tag'
import { sunlounger } from '../../../../components/props/roof/lounger'
import { tankTop } from '../../../../components/props/roof/tank-top'
import { slipper } from '../../../../components/props/roof/slipper'
import { roofSkin } from '../../../../components/props/roof/skin'
import { gate } from '../tung-tau-tsuen/approach/plan'
import { roofScenery } from './roof-place'
import { bayWidth, gateHalfWidth, road, roofTop } from '../tung-tau-tsuen/shops/plan'

// Loose things studied from two rooftop photographs (a sunlounger and a water tank top with drying beans; a
// patched roof) on the tallest road front, and the rubbish heaped at the road kerb in the Girard Road view.
// The road front roofs are seen, not walked. Copies no pixels.

// White film bags knotted and slumped on the road against the kerb, with sodden paper and card trailing along the
// gutter. +Z is toward the kerb, the heap is at the origin.
function kerbHeap() {
  const all = new T.Group(), r = random(611)
  for (let i = 0; i < 15; i++) {
    const made = bag(all, (['bag-0', 'bag-1', 'bag-2'] as const)[i % 3], ['#ffffff', '#ffffff', '#e8e2cc', '#ffffff', '#b0a890', '#ffffff'][i % 6])
    made.material = (made.material as T.MeshStandardMaterial).clone()
    ;(made.material as T.MeshStandardMaterial).emissive.set(i % 6 === 4 ? '#000000' : '#2a2a28')
    const near = i < 9, size = (near ? .85 : .4) + r() * .4
    made.scale.set(size * (.8 + r() * .5), size * (.55 + r() * .6), size * (.8 + r() * .4))
    const x = near ? (r() - .5) * .75 : (r() - .5) * 2.1
    made.position.set(x, near ? (i % 4 === 0 ? .1 : 0) : 0, .02 + (r() - .5) * .28)
    made.rotation.set((r() - .5) * .8, r() * 6.3, (r() - .5) * .8)
  }
  for (let i = 0; i < 46; i++) {
    const paper = wad(.018 + r() * r() * .06, ['#d8d6cc', '#c7bfa6', '#8b7a5c', '#d8d6cc', '#777468'][i % 5], 6100 + i, i % 9 === 0)
    paper.position.set((r() - .5) * (i < 20 ? 1 : 2.8), .006, .1 - r() * r() * .5)
    paper.rotation.y = r() * 6
    all.add(paper)
  }
  for (let i = 0; i < 130; i++) {
    const s = scrap((['paper', 'paper', 'crumbs', 'wrapper', 'card', 'crumbs', 'stick', 'film'] as const)[i % 8], 6200 + i)
    const x = (r() - .5) * (i < 50 ? 1.6 : 4.4)
    s.position.set(x, .004, .12 - r() ** 2 * .65)
    s.rotation.y = r() * 6
    all.add(s)
  }
  // A split cane basket tipped among the bags, as in the middle of the photographed heap.
  const cane = basket(.11, .18)
  cane.position.set(.14, .1, -.22)
  cane.rotation.set(-1.45, .2, .9)
  all.add(cane)
  const wet = puddle(2.6, .42, 613, .6)
  wet.position.set(.2, .002, .08)
  wet.rotation.y = Math.PI / 2
  all.add(wet)
  return all
}

// The roof of the eastern front's second bay.
export const studyRoof = { x: gate.x + gateHalfWidth + 1.5 * bayWidth, y: roofTop(6) - .008, z: gate.z, front: .5, back: 5.3 }

export function roofClutter(put: (piece: T.Object3D, id: string, x: number, y: number, z: number, yaw?: number) => void) {
  const { x, y, z, front, back } = studyRoof, id = 'road-roof-shed'
  const deck = roofSkin(bayWidth - .06, back - front)
  deck.userData.live = true
  put(deck, id, x, y, z + (front + back) / 2)
  put(sunlounger(), id, x + .1, y, z + 2.65, Math.PI + .3)
  for (const [i, [dx, dz, yaw]] of [[-.34, 2.02, 2.5], [-.46, 2.0, 2.85]].entries())
    put(slipper('#8a5a36', i ? -1 : 1), id, x + dx, y, z + dz, yaw)
  const tank = tankTop()
  // Instanced beans are left out of batching.
  tank.userData.live = true
  put(tank, id, x + .55, y, z + 4.3, Math.PI - .2)
  // Grit and paper blown toward the edges.
  const blown = new T.Group(), r = random(531)
  for (let i = 0; i < 70; i++) {
    const s = scrap((['crumbs', 'crumbs', 'paper', 'stick', 'crumbs', 'wrapper'] as const)[i % 6], 5300 + i)
    const side = i % 3, off = r() * r() * .3
    s.position.set(side === 0 ? (r() - .5) * 2.9 : (side === 1 ? -1 : 1) * (1.45 - off), 0, side === 0 ? back - .1 - off : front + 1 + r() * (back - front - 1.1))
    s.rotation.y = r() * 6
    s.scale.setScalar(.7)
    blown.add(tag(s, id))
  }
  put(blown, id, x, y, z)
  put(kerbHeap(), 'lane-litter', gate.x - 2.3, .001, gate.z + road.curb - .3)
  roofScenery(put)
}
