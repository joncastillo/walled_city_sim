import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { tag } from '../../../../engine/tag'

// What stands proud of an added storey, in an edge's frame: x along the face, -z out, y from the first floor.
// close: the face stands over the lane, so it gets the fine parts as well.
export function upperStructure(edge: T.Group, length: number, height: number, bays: number, storey: number,
  close: boolean, seed: number) {
  const r = random(600 + seed)
  // The floor slabs poke through the render, never quite in line from one builder to the next.
  for (let y = storey; y < height - .5; y += storey) {
    tag(box(edge, [length / 2, y - .06, -.03], [length - .02, .12, .06], '#8f897a'), 'lane-upper-block')
    if (close) tag(box(edge, [length / 2, y - .132, -.012], [length - .02, .024, .024], '#4f493e'), 'lane-upper-block')
  }
  if (!close || !bays) return
  // Waste and rain pipes climb between the window bays, socketed at every storey.
  for (let k = 1; k < bays; k += 2) {
    const x = k * length / bays + (r() - .5) * .06, fat = r() < .5 ? .055 : .038
    const colour = r() < .5 ? '#6e4b34' : '#55594f'
    const top = height - r() * 4
    tag(rod(edge, [x, 0, -.115], [x, top, -.115], fat, colour, 10), 'lane-upper-block')
    for (let y = 1; y < top; y += storey) {
      tag(rod(edge, [x, y, -.115], [x, y + .11, -.115], fat + .014, colour, 10), 'lane-upper-block')
      tag(box(edge, [x, y + .055, -.05], [fat * 2 + .07, .035, .1], '#3d362c'), 'lane-upper-block')
    }
  }
}
