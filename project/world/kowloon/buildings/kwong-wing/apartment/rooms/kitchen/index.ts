import { Mesh, MeshStandardMaterial } from 'three'
import { rod, wire } from '../../../../../../../../engine/objects'
import { about } from '../../../../../../../../engine/tag'
import { bays, kitchen as kitchenStart, lot } from '../../../plan'
import { counterSlab } from './counter-slab'
import { worktop } from './cooking-tiles'
import { backsplash } from './backsplash'
import { washingBowls } from './washing-bowls'
import { washingPair } from './washing-pair'
import { hob, sinkUnit, sinkDeck, gasCylinder } from './cooking'
import { kitchenBottle } from './kitchen-bottle'
import { pantry } from './pantry'
import { conditionFor } from '../../../../../condition'
import { wingProp } from '../../../../../../../components/household/wing-props'
import { utensilRail } from '../../../../../../../components/household/utensil-rail'
import { kitchenRailB } from './rail-b'
import { metal, turned } from '../../../../../../../components/household/fittings'
import type { Room } from '../../module'

// The kitchen at the window end: a tiled counter with stove, sink and gas, shelves and hanging pans above.
export function kitchen({ kit, n, bay, y, seed }: Room) {
  const { g, concrete, tiles, wood, iron, span, solid, shelf } = kit
  const north = bays[bay][0] + .05
  about(g, 'wing-kitchen', () => {
    const x0 = kitchenStart + .1, x1 = lot.east - .12
    // A notch behind the stove lets the gas line rise past the counter.
    const counter = n === 1 ? worktop(bay) : tiles
    const sinkX = x0 + 1.27
    if (n === 1 && bay === 1) {
      const slab = counterSlab(x1 - x0, sinkX - x0, worktop(bay, true))
      slab.position.set(x0, y + .72, north)
      g.add(slab)
    } else {
      if (n === 1) {
        span(x0, sinkX - .154, north + .07, north + .5, y + .72, y + .8, counter)
        span(sinkX + .154, x1, north + .07, north + .5, y + .72, y + .8, counter)
        for (const [from, to] of [[.07, .096], [.404, .5]]) {
          span(sinkX - .154, sinkX + .154, north + from, north + to, y + .72, y + .8, counter)
        }
      } else span(x0, x1, north + .07, north + .5, y + .72, y + .8, counter)
      span(x0, x0 + .32, north, north + .07, y + .72, y + .8, counter)
      span(x0 + .38, x1, north, north + .07, y + .72, y + .8, counter)
    }
    for (const x of [x0 + .04, (x0 + x1) / 2, x1 - .04]) span(x - .025, x + .025, north, north + .46, y, y + .72, concrete)
    if (n === 1 && bay === 2) backsplash(g, x0, y + .8, north, x1 - x0, sinkX - x0)
    else span(x0, x1, north, north + .012, y + .8, y + 1.3, counter)
    // Two burners with a wok and a kettle.
    const gas = x0 + .35
    if (n === 1) {
      const kettle = bay === 0 || bay === 1 ? wingProp('kettle') : undefined
      hob(g, x0, y + .8, north, kettle, bay === 2)
      if (bay === 0 && kettle) {
        // Turn the spout towards the front and keep the foot just clear of the burner.
        kettle.rotation.y = -.55
        kettle.position.y += .0003
        // Dull the scoured aluminium without changing the shared 1B finish.
        kettle.traverse(part => {
          if (!(part instanceof Mesh) || !(part.material instanceof MeshStandardMaterial)) return
          const finish = part.material.clone()
          finish.color.set('#ccc5b9')
          finish.normalScale.setScalar(.48)
          finish.roughness = 1.18
          part.material = finish
        })
      }
      sinkDeck(g, sinkX, y + .8, north + .25)
      sinkUnit(g, sinkX, y + .8, north + .25, bay)
      if (bay === 0) kitchenBottle(g, gas, y, north + .25)
      else gasCylinder(g, gas, y, north + .25)
    } else {
      span(x0 + .08, x0 + .72, north + .08, north + .42, y + .8, y + .86, '#3c3d3b')
      rod(g, [x0 + .24, y + .86, north + .25], [x0 + .24, y + .94, north + .25], .15, '#2f302e', 18)
      rod(g, [x0 + .56, y + .86, north + .25], [x0 + .56, y + 1.0, north + .25], .09, '#a8aaa4', 16)
      span(x0 + .85, x1 - .05, north + .06, north + .42, y + .8, y + .815, '#7d8784')
      rod(g, [x0 + 1.1, y + .815, north + .08], [x0 + 1.1, y + 1.02, north + .08], .014, iron, 8)
      rod(g, [x0 + 1.1, y + 1.02, north + .08], [x0 + 1.1, y + 1.02, north + .24], .014, iron, 8)
      rod(g, [x0 + .35, y, north + .25], [x0 + .35, y + .58, north + .25], .16, '#b0483a', 16)
      rod(g, [gas, y + .58, north + .25], [gas, y + .62, north + .25], .032, iron, 8)
    }
    if (n !== 1 || bay !== 0) wire(g, [
      [gas, y + .62, north + .25], [gas, y + .65, north + .24], [gas, y + .66, north + .08],
      [gas, y + .71, north + .04], [gas, y + .8, north + .04], [gas, y + .83, north + .08],
    ], .012, '#2a2a28')
    if (n === 1) {
      if (bay === 1) washingPair(g, x0 + 1, y, north + .25)
      else if (bay === 2) washingBowls(g, x0 + 1, y, north + .25)
      else turned(g, 'Enamel washing bowl', [x0 + 1, y, north + .25], [
        [0, 0], [.115, 0], [.13, .015], [.162, .14], [.17, .146], [.17, .156],
        [.16, .156], [.125, .023], [.11, .008], [0, .008],
      ], metal('#537561'))
      pantry(g, x0, y + 1.55, north, x1 - x0, seed, wood, bay)
      pantry(g, x0, y + 1.92, north, x1 - x0 - .4, seed + 4, wood, bay)
    } else {
      rod(g, [x0 + 1.0, y, north + .25], [x0 + 1.0, y + .2, north + .25], .17, '#5b7a58', 16)
      shelf(x0, x1, north, 1, y + 1.55, seed)
      shelf(x0, x1 - .4, north, 1, y + 1.92, seed + 4)
    }
    if (n === 1 && bay === 1) kitchenRailB(g, x0 + .1, y + 1.48, north + .06)
    else utensilRail(g, x0 + .1, y + 1.48, north + .06, seed + 2, n === 1, conditionFor(seed + 2, 'kitchen'))
    solid(n, x0, x1, north, north + .5)
  })
}
