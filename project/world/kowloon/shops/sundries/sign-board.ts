import type * as T from 'three'
import { box, rod } from '../../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { reclaimed } from '../../../../materials/reclaimed'

// The timber backing, frame and fixings behind an enamel sign mounted just proud of the wall.
export function signBoard(g: T.Group, x: number, y: number, face: number, width: number, height: number) {
  const timber = reclaimed(2), iron = aged('#45382c')
  box(g, [x, y, face - .011], [width + .05, height + .045, .022], timber)
  for (const s of [-1, 1]) {
    box(g, [x, y + s * (height / 2 + .012), face - .028], [width + .06, .024, .016], timber)
    box(g, [x + s * (width / 2 + .017), y, face - .028], [.026, height + .048, .016], timber)
    for (const t of [-1, 1]) {
      const sx = x + s * (width / 2 - .045), sy = y + t * (height / 2 - .04)
      rod(g, [sx, sy, face - .023], [sx, sy, face - .031], .011, iron, 10)
    }
    // Iron straps turned over the top edge into the wall.
    box(g, [x + s * width * .32, y + height / 2 + .042, face - .02], [.028, .04, .036], iron)
  }
}
