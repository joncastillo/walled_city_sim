import * as T from 'three'
import { random } from '../../../../engine/objects'
import { carrierBag, paperBall, scrap, settle, soddenSheet, type Scrap } from '../ground'

// Rubbish banked against a wall: tied and slumped bags at the back, soaked sheets sliding off them and small
// litter round the foot. The wall is toward -X; nothing reaches past -wide/2. About `high` metres tall.
export function rubbishBank(wide = .34, long = .9, seed = 7, { high = .16, tints = ['#565a5c', '#6f4f52', '#3f4a58', '#77705c'] } = {}) {
  const g = new T.Group(), r = random(seed)
  const add = (thing: T.Object3D, x: number, z: number, y = .001) => {
    thing.position.set(x, y, z); thing.rotation.y = r() * 6.3
    thing.position.x += Math.max(0, -wide / 2 - new T.Box3().setFromObject(thing).min.x)
    g.add(thing)
  }
  // The order is the order things were dropped: `settle` rests each on those before it. Flat litter goes
  // down first, so that nothing soft is draped down the side of a bag and stretched.
  const kinds: Scrap[] = ['wrapper', 'wrapper', 'film', 'stick', 'crumbs', 'crumbs']
  for (let i = 0; i < 30; i++) add(scrap(kinds[Math.floor(r() * kinds.length)], seed * 100 + i), -wide / 2 + r() * wide, (r() - .5) * long)
  for (let i = 0; i < 16; i++) {
    const size = .08 + r() * .09
    add(soddenSheet(size, size * (.6 + r() * .35), seed * 200 + i, i, { high: .012 + r() * .014, rolls: 1 + i % 2 }), -wide / 2 + r() * wide * .85, (r() - .5) * long * .85)
  }
  // Then the bags: a row along the wall, biggest in the middle, and three slumped on top of them.
  for (let i = 0; i < 9; i++) {
    const top = i >= 6, z = top ? (i - 7) * long * .17 : (i - 2.5) * long * .14
    const size = high * (top ? .36 : .56 - Math.abs(i - 2.5) * .05) * (.9 + r() * .2)
    add(carrierBag(size, seed * 11 + i, tints[i % tints.length]), -wide / 2 + (top ? .05 : .09) + r() * .05, z + (r() - .5) * .04)
  }
  // Balls of paper that have rolled to the foot.
  for (let i = 0; i < 12; i++) add(paperBall(.016 + r() * .022, seed * 300 + i), wide * (r() * .4), (r() - .5) * long * .9)
  return settle(g, high)
}
