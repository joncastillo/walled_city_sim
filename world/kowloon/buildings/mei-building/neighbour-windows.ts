// The neighbours' two windows on 4/F, seen from outside because their door stays shut: a shut casement set back
// behind the iron bars, a concrete sill and drip hood, and the run-off below. All of it is inferred. Nothing
// here joins the light bake.
import * as T from 'three'
import { windowPane } from '../../../../components/architecture/window-pane'
import { aged } from '../../../../materials/oxidation'
import { joinery, sillStain } from './window-joinery'
import { lot } from './plan'

type Side = 'north' | 'south' | 'east'
type Hole = { from: number, to: number, sill: number, head: number }

export function neighbourWindow(parent: T.Object3D, side: Side, floor: number, { from, to, sill, head }: Hole, seed: number) {
  // Drawn in its own frame: x along the wall, z out of it, zero on the outer face.
  const g = new T.Group(), wide = to - from, tall = head - sill, mid = floor + (sill + head) / 2
  const middle = (from + to) / 2
  if (side === 'east') { g.position.set(lot.east, 0, middle); g.rotation.y = Math.PI / 2 }
  else {
    g.position.set(middle, 0, side === 'south' ? lot.south : lot.north)
    if (side === 'north') g.rotation.y = Math.PI
  }
  const paint = aged('#56705f'), stone = aged('#8f8b80')
  // The bars stand .07 in from the face; the casement is behind them.
  const pane = windowPane(wide - .06, tall - .06, seed)
  pane.position.set(0, mid, -.118)
  g.add(pane)
  for (const s of [-1, 1]) joinery(g, [s * (wide / 2 - .022), mid, -.108], [.05, tall, .044], paint)
  joinery(g, [0, mid, -.105], [.036, tall - .08, .032], paint)
  for (const y of [sill + .026, head - .026]) joinery(g, [0, floor + y, -.1055], [wide - .09, .052, .048], paint)
  // The sill throws water clear of the wall; the hood keeps some of it off the head.
  joinery(g, [0, floor + sill - .024, 0], [wide + .12, .064, .13], stone, .012)
  joinery(g, [0, floor + head + .031, .012], [wide + .14, .068, .07], stone, .012)
  sillStain(g, [0, floor + sill - .056, .004], wide + .24, .8, 61 + seed)
  g.traverse(o => { o.userData.excludeFromBake = true })
  parent.add(g)
}
