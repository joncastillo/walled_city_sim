import * as T from 'three'
import { shelfCat } from './shelf'
import { describe } from '../../../../engine/entities'

// Three cats: a black, the tabby and a ginger. The first is the tabby's picture under a tint.
const tints = ['#3c3a40', '#ffffff', '#ffbf7a']

// A cat on a ledge at the origin, its head to +X and turned towards +Z. It rests with its paws tucked under, or
// sits upright at the edge with its tail hanging over. 'own' keeps the pictured tabby whatever the coat number.
export function cat(coat = 0, turn = .9, sit = false, own = false) {
  const g = new T.Group()
  shelfCat(g, turn, sit, own ? '#ffffff' : tints[coat % tints.length])
  describe(g, 'animal', 'cat', ['P61', 'P62', 'P63', 'P64', 'P65', 'P66'])
  return g
}
