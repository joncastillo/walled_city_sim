import * as T from 'three'
import { box, rod } from '../../../../engine/objects'
import { plain } from '../worn-kit'
import { pad } from './pad'
import { print } from './cloth'
import { quilt, blanket } from './covers'
import { hanger } from './hangers'

// A second bed slung above the first: a plank tray on four steel hangers from the ceiling, with a mattress, a
// quilt, a rolled blanket and a pillow. Origin under the middle of its boards; rise is the height from there to
// the ceiling. quilted false leaves the mattress bare, for a bed that lays its own cover.
export function hungBed(wood: T.Material | string, width = .66, length = 1.7, rise = .65, quilted = true) {
  const g = new T.Group(), nail = plain('#2e2a24', .5, .7)
  for (let i = 0; i < 5; i++) box(g, [-width / 2 + (i + .5) * width / 5, .012, 0], [width / 5 - .008, .024, length], wood)
  for (const s of [-1, 1]) {
    box(g, [s * (width / 2 + .012), .05, 0], [.024, .1, length + .048], wood)
    box(g, [0, .05, s * (length / 2 + .012)], [width, .1, .024], wood)
    // Nails through the end boards into the side rails.
    for (const x of [-1, 1]) for (const y of [.026, .076])
      rod(g, [x * (width / 2 - .014), y, s * (length / 2 + .023)], [x * (width / 2 - .014), y, s * (length / 2 + .027)], .006, nail, 8)
    for (const x of [-1, 1]) hanger(g, x * (width / 2 + .012), s * (length / 2 - .1), rise)
  }
  // A thick mattress under the quilt, which hangs a little over the rails in folds.
  pad(g, [0, .085, .02], [width - .04, .12, length - .12], print('ticking'), .035, .002, 1)
  if (quilted) quilt(g, width, length)
  blanket(g, width, length, quilted)
  pad(g, [0, .18, length / 2 - .2], [width - .2, .062, .26], print('pillow'), .031, .002, 7)
  return g
}
