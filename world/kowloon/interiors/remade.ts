// Things modelled afresh with their own finishes, fittings and wear, under the names the room modules use. They take
// the place of the older prop of the same name and are given nothing further when stood.
import * as T from 'three'
import { ceilingFan } from '../../../components/household/ceiling-fan'
import { cordCoil } from '../../../components/props/brush-works/cord-coil'
import { toolBoard } from '../../../components/props/brush-works/tool-board'
import { cupboard } from '../../../components/props/brush-works/cupboard'
import { brushWheel } from '../../../components/props/brush-works/wheel'

export const remade: Record<string, (seed: number) => T.Object3D> = {
  brushwheel: brushWheel,
  cordcoil: cordCoil,
  cupboard,
  brushtools: toolBoard,
  // The shared fan, hung just under a 2.52 m ceiling. No two turn at quite the same speed.
  ceilfan: seed => {
    const g = new T.Group(), fan = ceilingFan(.2, seed % 7, 1.6 + seed % 5 * .15)
    fan.position.y = 2.515
    g.add(fan)
    return g
  },
}
