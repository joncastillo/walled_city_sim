import * as T from 'three'
import { random } from '../../../engine/objects'
import { basket, puddle, scrap, wad } from '../ground'
import { bag } from '.'
import { tieBag } from './castoffs'
import { contact } from './contact'
import { loosePage } from './scraps'

// Polythene: tighter highlights than the shared refuse film, and a little light held inside the white ones.
const glossy = new Map<T.Material, T.MeshStandardMaterial>()
function polythene(source: T.MeshStandardMaterial) {
  let film = glossy.get(source)
  if (!film) {
    film = source.clone()
    film.roughness = .38
    film.metalness = .08
    film.normalScale.set(.8, .8)
    film.emissive.set('#242422')
    glossy.set(source, film)
  }
  return film
}

// White film bags knotted and slumped on the road against the kerb, with sodden paper and card trailing along the
// gutter. +Z is toward the kerb, whose face is about z .3; the heap is at the origin on the road surface.
export function kerbHeap() {
  const all = new T.Group(), r = random(611)
  // The gutter runs wet along the kerb: a long sheet of dark water under everything, breaking into pools.
  // Soaked asphalt spreads a hand or two beyond the standing water.
  for (const [x, z, wide, long] of [[.1, .02, 3.6, .9], [-1.9, .14, 2, .5], [2.2, .1, 2.2, .55]]) {
    const soaked = contact(all, wide, long, .002)
    soaked.position.set(x, .011, z)
  }
  for (const [x, z, wide, long, seed] of [[.15, .09, 3.1, .42, 613], [-1.95, .17, 1.5, .24, 617], [2.1, .14, 1.7, .3, 619], [.05, -.16, 1.3, .55, 623]]) {
    const wet = puddle(wide, long, seed, 2.2)
    wet.position.set(x, .012 + (seed - 613) * .0001, z)
    all.add(wet)
  }
  contact(all, 1.5, .75, .016).position.set(-.02, .016, .02)
  // The bags lean on each other: the big ones at the back against the kerb, smaller ones spilled in front,
  // two riding on top. x, y, z, size, squash and tint.
  const tints = ['#f4f4ee', '#e9e6d8', '#f4f4ee', '#c9c6ba']
  const lie: [number, number, number, number, number, number][] = [
    [-.34, 0, .1, 1.05, .8, 0], [.02, 0, .13, 1.15, .95, 1], [.36, 0, .08, .9, .75, 2], [-.14, 0, -.1, .8, .6, 2],
    [-.17, .15, .08, .78, .8, 0], [.19, .14, .1, .66, .85, 3], [-.6, 0, .05, .7, .55, 1], [.62, 0, .12, .62, .6, 0],
    [-1.12, 0, .14, .52, .5, 3], [1.18, 0, .1, .48, .45, 2],
  ]
  for (const [i, [x, y, z, size, squash, tint]] of lie.entries()) {
    const made = bag(all, (['bag-0', 'bag-1', 'bag-2'] as const)[i % 3], tints[tint])
    made.material = polythene(made.material as T.MeshStandardMaterial)
    made.scale.set(size * (.9 + r() * .3), size * squash, size * (.85 + r() * .25))
    made.position.set(x, y, z)
    made.rotation.set((r() - .5) * .35, r() * 6.3, (r() - .5) * .35)
    // Most are still tied; two have burst and lie flat-mouthed.
    if (size > .55 && i !== 3 && i !== 7) tieBag(all, made, r)
  }
  for (let i = 0; i < 46; i++) {
    const paper = wad(.018 + r() * r() * .05, ['#d8d6cc', '#c7bfa6', '#8b7a5c', '#d8d6cc', '#777468'][i % 5], 6100 + i, i % 9 === 0)
    paper.position.set((r() - .5) * (i < 20 ? 1 : 2.8), .006, .1 - r() * r() * .5)
    paper.rotation.y = r() * 6
    all.add(paper)
  }
  // Newspaper sheets plastered down in the wet, one caught half up the heap.
  for (const [x, y, z, turn, tip] of [[-.82, .004, .05, .5, 0], [.82, .004, -.06, 2.4, 0], [1.55, .004, .14, 4.1, 0], [-1.55, .004, .1, 1.3, 0], [.3, .05, -.17, .2, -.45]]) {
    const page = new T.Group()
    loosePage(page, r)
    page.position.set(x, y, z)
    page.rotation.set(tip, turn, 0)
    all.add(page)
  }
  for (let i = 0; i < 130; i++) {
    const s = scrap((['paper', 'paper', 'crumbs', 'wrapper', 'card', 'crumbs', 'stick', 'film'] as const)[i % 8], 6200 + i)
    const x = (r() - .5) * (i < 50 ? 1.6 : 4.4)
    s.position.set(x, .004, .12 - r() ** 2 * .65)
    s.rotation.y = r() * 6
    all.add(s)
  }
  // A split cane basket tipped on its side, half buried under the bags, as in the middle of the photographed heap.
  const cane = basket(.12, .2)
  cane.position.set(.2, .1, -.13)
  cane.rotation.set(-1.25, 0, 1.0)
  all.add(cane)
  return all
}
