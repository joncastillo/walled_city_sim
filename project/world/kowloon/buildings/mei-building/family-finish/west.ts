// The wall the bunks stand against: rubbed and greasy at pillow height, lined with old newspaper by each bed.
import type * as T from 'three'
import { hat, papers, sheet } from '../flat-kit'
import { paintedWall } from './face'
import { deep } from './plan'

export function west(g: T.Object3D) {
  // Seen from the room, left is the south end: u is the depth less z.
  const w = paintedWall(g, {
    from: [0, deep], to: [0, 0], seed: 539,
    marks: [{ kind: 'rub', u: 1.1, h: .75, w: 1.7, t: .4 }, { kind: 'rub', u: 3.0, h: 1.0, w: 1.7, t: .4 },
      { kind: 'hands', u: 1.95, h: 1.2, w: .4, t: .7 }, { kind: 'damp', u: .35, h: .5, w: .9, t: .8 }, { kind: 'damp', u: 4.8, h: 1.9, w: .8, t: .7 }],
  })
  for (const [u, h, seed, turn] of [[.62, .95, 3, .02], [1.08, .93, 4, -.03], [1.52, .97, 7, .015], [2.72, 1.3, 5, -.02], [3.2, 1.28, 8, .03]]) sheet(w, u, h, .42, .5, turn, papers.newsprint(seed), .006)
  hat(w, 4.98, 1.78)
}
