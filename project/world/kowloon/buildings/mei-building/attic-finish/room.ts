// What stands on the loft floor and runs under its ceiling: a crate Mei does her homework on, her satchel and
// slippers, the lamp's flex, and the contact patches under the bed and drawers. All of it is inferred.
import * as T from 'three'
import { add, bar, block, cord, finish, grounded, sandals, sheet } from '../flat-kit'
import { deep, wide } from './plan'

export function room(g: T.Group) {
  // The bed mat and the drawer tower.
  grounded(g, 1.87, 1, .76, 1.72)
  grounded(g, 1.15, deep - .22, .5, .38)

  // An upturned fruit crate under the window: two exercise books, a pencil tin and an enamel mug.
  const pine = finish('#9a7a4a', .8, 0, 'wood'), x = 1.08, z = .19
  for (const s of [-1, 1]) {
    block(g, [x + s * .19, .14, z], [.022, .28, .28], pine)
    for (const h of [.04, .14, .235]) block(g, [x, h, z + s * .135], [.36, .065, .012], pine)
  }
  for (const s of [-1, 0, 1]) block(g, [x, .287, z + s * .096], [.42, .014, .088], pine)
  grounded(g, x, z, .42, .3)
  block(g, [x - .09, .299, z + .01], [.15, .008, .2], finish('#3f6c8c', .8), .22)
  block(g, [x - .075, .306, z], [.15, .007, .2], finish('#e2dcc6', .9), -.12)
  block(g, [x + .09, .31, z - .06], [.18, .032, .06], finish('#a93a30', .35, .5), .1)
  bar(g, [x + .02, .306, z + .05], [x + .14, .306, z + .1], .004, finish('#c9952e', .6), 6)
  const enamel = finish('#dcd8c8', .3, 0, 'china')
  add(g, new T.CylinderGeometry(.038, .035, .085, 20), enamel, [x + .16, .337, z + .07])
  add(g, new T.TorusGeometry(.038, .0035, 6, 20).rotateX(Math.PI / 2), finish('#2c4a7a', .4), [x + .16, .38, z + .07])
  add(g, new T.TorusGeometry(.024, .006, 6, 14), enamel, [x + .2, .338, z + .07])

  // Her satchel leans against the drawers, its straps flopped on the floor.
  const canvas = finish('#5a6440', .95, 0, 'cloth'), leather = finish('#4a2f1c', .6)
  const bag = new T.Group()
  bag.position.set(.7, 0, deep - .12)
  bag.rotation.x = .16
  g.add(bag)
  block(bag, [0, .14, 0], [.3, .27, .1], canvas)
  block(bag, [0, .215, -.055], [.31, .13, .012], canvas)
  for (const s of [-.08, .08]) {
    block(bag, [s, .175, -.064], [.028, .09, .006], leather)
    block(bag, [s, .15, -.069], [.036, .022, .005], finish('#a4843f', .35, .8))
    cord(g, [[.7 + s, .27, deep - .06], [.7 + s * 2.2, .1, deep - .16], [.7 + s * 2.6, .012, deep - .18]], .008, leather)
  }
  grounded(g, .7, deep - .14, .34, .18)
  sandals(g, 1.34, .62, -1.7, '#c2564a')
  grounded(g, 1.34, .62, .22, .24)

  // The flex from the switch wire across the slab to the bulb, held by two cleats.
  const braid = finish('#2e2720', .8, 0, 'braid'), top = 2.512
  cord(g, [[wide - .014, top - .01, deep - .25], [wide - .3, top, deep - .5], [1.5, top - .012, 1.2], [1.15, top, 1.05]], .0042, braid)
  for (const [cx, cz] of [[wide - .3, deep - .5], [1.5, 1.2]]) block(g, [cx, top + .002, cz], [.022, .008, .035], finish('#d9d1b8', .4, 0, 'china'))
  // A strip of fly paper hung beside the lamp, spotted.
  sheet(g, .72, 2.2, .045, .42, .05, c => {
    c.fillStyle = '#a8782a'
    c.fillRect(0, 0, 28, 260)
    c.fillStyle = '#1c130b'
    for (let i = 0; i < 46; i++) c.fillRect((i * 17) % 26, (i * 71) % 250 + 4, 2 + i % 2, 2)
  }, 0).position.z = 1.45
  bar(g, [.72, 2.41, 1.45], [.72, 2.52, 1.45], .001, braid, 4)
}
