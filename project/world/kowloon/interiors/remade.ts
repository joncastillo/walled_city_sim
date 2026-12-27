// Things modelled afresh with their own finishes, fittings and wear, under the names the room modules use. They take
// the place of the older prop of the same name and are given nothing further when stood.
import * as T from 'three'
import { almirah } from '../../../components/household/almirah'
import { rod } from '../../../../engine/objects'
import { narrated } from './narrated'
import { ceilingFan } from '../../../components/household/ceiling-fan'
import { coilSpring } from '../../../components/props/coil-spring'
import { cordCoil } from '../../../components/props/brush-works/cord-coil'
import { toolBoard } from '../../../components/props/brush-works/tool-board'
import { cupboard } from '../../../components/props/brush-works/cupboard'
import { hungTube } from '../../../components/household/hung-tube'
import { bristleSacks } from '../../../components/props/brush-works/bristle-sacks'
import { workStool } from '../../../components/props/brush-works/work-stool'
import { brushWheel } from '../../../components/props/brush-works/wheel'
import { workStool as kitchenStool } from '../../../components/household/work-stool'

// The dumpling works' seven stools, dstool0 to dstool6; its room module says which stands where.
const dumplingStools = Object.fromEntries(Array.from({ length: 7 }, (_, i) => ['dstool' + i, () => {
  const g = new T.Group()
  g.userData.doc = narrated('stool')
  g.add(kitchenStool(i))
  return g
}]))

export const remade: Record<string, (seed: number) => T.Object3D> = {
  almirah2: almirah,
  brushwheel: brushWheel,
  // The shared bare batten, lit, wired up to the 2.52 m ceiling with its length along x.
  tubelight: () => {
    const g = new T.Group(), tube = hungTube(1.2, 1.1, .1)
    tube.rotation.y = Math.PI / 2
    tube.position.y = 2.418
    g.add(tube)
    // A bakelite rose on the ceiling at the head of each hanging wire, and the chain beside it.
    for (const side of [-1, 1]) {
      const x = side * .452, z = -side * .012
      rod(g, [x, 2.505, z], [x, 2.518, z], .026, '#8f8774', 14)
      rod(g, [x, 2.45, -z], [side * .43, 2.514, z], .0032, '#77756c', 5)
    }
    return g
  },
  cordcoil: cordCoil,
  coil: coilSpring,
  cupboard,
  brushtools: toolBoard,
  bristlesacks: bristleSacks,
  workstool: workStool,
  ...dumplingStools,
  // The shared fan, hung just under a 2.52 m ceiling. No two turn at quite the same speed.
  ceilfan: seed => {
    const g = new T.Group(), fan = ceilingFan(.2, seed % 7, 1.6 + seed % 5 * .15)
    fan.position.y = 2.515
    g.add(fan)
    return g
  },
}
