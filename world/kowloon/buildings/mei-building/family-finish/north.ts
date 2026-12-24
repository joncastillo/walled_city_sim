// The wall behind the stair: the stair door's frame, tiles behind the cooking corner, the meter switch, family
// photographs, a school certificate, a child's drawings, the rice shop's calendar and a hat on its nail.
import type * as T from 'three'
import { doorFrame, hat, papers, photo, sheet, socket, splashback, switchRun } from '../flat-kit'
import { calendar } from './calendar'
import { paintedWall } from './face'
import { stairOpening, wide } from './plan'

export function north(g: T.Object3D) {
  const [a, b] = stairOpening
  const w = paintedWall(g, {
    from: [0, 0], to: [wide, 0], seed: 532, holes: [{ u: [a, b], h: [0, 2.05] }],
    marks: [{ kind: 'grease', u: 4.35, h: 1.55, w: 1.1, t: 1.0 }, { kind: 'soot', u: 4.35, h: 2.2, w: 1.2, t: .6 },
      { kind: 'damp', u: 4.95, h: .35, w: .7, t: .5 }, { kind: 'rub', u: 1.3, h: .75, w: 1.2, t: .35 },
      { kind: 'hands', u: a - .12, h: 1.2, w: .25, t: .6 }],
  })
  doorFrame(w, a, b, 2.05, '#5d3a2a')
  sheet(w, (a + b) / 2, 2.31, .25, .25, Math.PI / 4, papers.fortune, 0)
  splashback(w, 3.98, 5.3, .5, 1.46, 533)
  switchRun(w, 5.5, 1.34, 2.5)
  calendar(w, 3.55, 1.42)
  socket(w, 3.86, .72)
  hat(w, .48, 1.78)
  photo(w, 1.98, 1.66, .32, .24, 5)
  photo(w, 1.56, 1.72, .15, .2, 1, .03)
  sheet(w, 1.14, 1.66, .34, .25, -.02, papers.award, 0)
  sheet(w, .62, 1.3, .24, .19, .06, papers.drawing)
  sheet(w, .34, 1.38, .2, .17, -.08, papers.drawing)
}
