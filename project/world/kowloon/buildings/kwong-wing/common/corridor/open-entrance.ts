import { rod } from '../../../../../../../engine/objects'
import type { WingKit } from '../../kit'
import { corridor, doorZ } from '../../plan'

// Swing in on the south jamb to leave a clear turn into the toilet on the north side.
// The frame made by wallZ projects 70 mm from the corridor centre line.
export function openEntrance({ g, span, solid, wood, iron }: WingKit, n: number, bay: number, y: number) {
  const hinge = corridor + .072, end = hinge + .832
  const front = doorZ(bay) + .42, back = front + .044
  span(hinge, end, front, back, y + .012, y + 2.044, wood)
  solid(n, hinge, end, front, back)
  for (const lift of [.19, 1.03, 1.76]) {
    rod(g, [hinge, y + lift, front], [hinge, y + lift + .09, front], .007, iron, 8)
  }
  for (const face of [front, back]) {
    const out = face === front ? -1 : 1
    const grip = face + out * .028, slip = face + out * .003
    span(end - .132, end - .082, Math.min(face, grip), Math.max(face, grip), y + .98, y + 1.03, iron)
    span(hinge + .326, hinge + .506, Math.min(face, slip), Math.max(face, slip), y + 1.45, y + 1.72, '#a3241c')
  }
}
