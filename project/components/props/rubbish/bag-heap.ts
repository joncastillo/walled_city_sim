import * as T from 'three'
import { random } from '../../../../engine/objects'
import { scrap, wad } from '../ground'
import { bag } from '.'
import { tieBag } from './castoffs'
import { contact } from './contact'

// A small heap of knotted film bags put out at the kerb, with the paper that has worked loose round its foot. The
// first tint is the commonest. Call loadRubbish first. Metres, on y 0, long side along X.
export function bagHeap({ wide = 1, deep = .42, tints = ['#efeee8', '#d9cdc9', '#c8c6bd'], seed = 1 } = {}) {
  const g = new T.Group(), r = random(seed * 131 + 7)
  contact(g, wide * 1.3, deep * 1.3, .003)
  const low = Math.max(3, Math.round(wide * 4.5)), high = Math.round(low * .6)
  for (let i = 0; i < low + high; i++) {
    const up = i >= low, run = up ? (i - low + .5) / high : (i + .5) / low
    const made = bag(g, (['bag-0', 'bag-1', 'bag-2'] as const)[(i + seed) % 3], tints[i % 4 === 3 ? 2 : i % 2])
    const size = (up ? .82 : 1.02) + r() * .24
    made.scale.set(size, size * (.68 + r() * .28), size * (.8 + r() * .2))
    made.position.set((run - .5) * (wide - .36) * (up ? .66 : 1), up ? .19 + r() * .08 : -.004, (r() - .5) * deep * (up ? .15 : .3))
    made.rotation.set((r() - .5) * .35, r() * 6.3, (r() - .5) * .35)
    if (i % 4 !== 2) tieBag(g, made, r)
  }
  for (let i = 0; i < Math.round(wide * 24); i++) {
    const loose = i % 3 ? wad(.014 + r() * .03, ['#d8d6cc', '#c7bfa6', '#b9994f'][i % 3], seed * 100 + i)
      : scrap((['paper', 'wrapper', 'card'] as const)[i % 9 / 3], seed * 100 + i)
    loose.position.set((r() - .5) * (wide + .3), .005, (r() - .5) * deep)
    loose.rotation.y = r() * 6.3
    g.add(loose)
  }
  return g
}
