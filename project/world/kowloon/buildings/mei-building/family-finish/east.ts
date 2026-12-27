// The lane-side wall of the family home: two barred windows with timber casements and the switch. The south end is
// behind a bunk, so nothing is hung there.
import type * as T from 'three'
import { switchRun, windowFrame } from '../flat-kit'
import { paintedWall } from './face'
import { deep, wide, windows } from './plan'

export function east(g: T.Object3D) {
  const [small, large] = windows('east')
  const w = paintedWall(g, {
    from: [wide, 0], to: [wide, deep], seed: 531,
    holes: windows('east').map(o => ({ u: [o.from, o.to], h: [o.sill, o.head] })),
    marks: [{ kind: 'damp', u: small.from + .3, h: .55, w: .8, t: .7 }, { kind: 'damp', u: 3.3, h: .5, w: 1.2, t: .65 },
      { kind: 'rub', u: 4.6, h: .8, w: .7, t: .4 }, { kind: 'hands', u: 1.32, h: 1.25, w: .3, t: .35 }],
  })
  windowFrame(w, small.from, small.to, small.sill, small.head, ['#8c4a3c', '#d8c9a4'])
  // The settee stands under this one, so it has no curtain to fall behind the back.
  windowFrame(w, large.from, large.to, large.sill, large.head, null, undefined, true)
  switchRun(w, 1.34, 1.36, 2.5)
}
