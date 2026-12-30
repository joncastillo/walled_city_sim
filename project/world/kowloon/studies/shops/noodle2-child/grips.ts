// Contact poses for the workshop child. Times are seconds in the workshop loop.
import { mixShapes, type HandShape } from '../../../../../components/characters/people/hand'
import { ease } from '../../../../../components/characters/people/pose'
import type { Side } from '../../../../../components/characters/people/skeleton'
import { mixed, shapesFor, SHAPES, type Fingered, type Shapes } from '../noodle-hands'

export const pokes = [5.55, 6.3, 7.05, 7.55]
export const taps = [1.55, 2.1]
export const kneadStart = 36.75
export const beat = .31
export const strokes = 20
export const rollStart = 43.7
export const rollBeat = .36

// Negative at the first reach and positive at the next, as on the arm track.
export const rollStroke = (t: number) => -Math.cos((t - rollStart) * Math.PI / rollBeat)

const pulse = (t: number, peak: number, rise: number, fall: number) =>
  ease(1 - Math.abs(t - peak) / (t < peak ? rise : fall))

// Odd beats bring the hands together. The upper hand presses and the lower one supports.
export function pressure(t: number) {
  const step = (t - kneadStart) / beat
  if (step <= 0 || step >= strokes) return 0
  return ease(1 - Math.abs(step % 2 - 1))
}

// The joint solver aims the centres of the tips at one another. Stop short by
// the two pad radii (estimated from the phalanges as in hand.ts) plus a fold.
export function childShapes(child: Fingered, side: Side): Shapes {
  const shapes = shapesFor(child, side)
  const index = child.jointsIn(side, 'index', shapes.take)
  const thumb = child.jointsIn(side, 'thumb', shapes.take)
  const pads = .23 * index[0].distanceTo(index[1]) + .29 * thumb[0].distanceTo(thumb[1])
  const gap = pads + (side === 'L' ? .002 : .004)
  let open = 0, closed = 1
  for (let i = 0; i < 12; i++) {
    const u = (open + closed) / 2
    const pose = mixShapes(shapes.take, shapes.cloth, u)
    const a = child.jointsIn(side, 'index', pose)[3], b = child.jointsIn(side, 'thumb', pose)[3]
    if (a.distanceTo(b) < gap) closed = u
    else open = u
  }
  shapes.cloth = mixShapes(shapes.take, shapes.cloth, open)
  return shapes
}

// Keep the pads still on contact. Let the remaining fingers take up the load.
export function contactPose(side: Side, t: number, pose: HandShape, shapes: Shapes, tug: number): HandShape {
  if (t < 3.8 || t > 47.5) {
    const weight = t > 47.5 ? ease((t - 47.5) / .5) : ease((3.8 - t) / .4)
    const lift = side === 'R' ? Math.max(...taps.map(at => pulse(t, at, .22, .25))) : 0
    return mixed(pose, mixed(shapes.hook, shapes.loose, lift), weight)
  }
  if (side === 'R' && t > 5 && t < 8) {
    const press = Math.max(...pokes.map(at => pulse(t, at, .09, .16)))
    const point = mixed(shapes.poke, shapes.press, .32 * press)
    return mixed(pose, point, ease((t - 5) / .25) * ease((8 - t) / .25))
  }
  const left = side === 'L'
  const grip = left ? ease((t - 27.55) / .2) * ease((30.25 - t) / .25)
    : ease((t - 31) / .15) * ease((32.75 - t) / .2)
  if (grip > 0) {
    const cloth = shapes.cloth
    const support = mixShapes(left ? shapes.loose : shapes.hold, SHAPES.cloth, left ? .28 : .48 + .52 * tug)
    return mixed(pose, { ...support, index: cloth.index, thumb: cloth.thumb, spread: cloth.spread, aside: cloth.aside }, grip)
  }
  if (t > rollStart && t < 45.9) {
    // On the return stroke the fingers gather the dough back under the palm.
    const gather = (1 - rollStroke(t)) * .5
    const rolling = mixed(shapes.flat, shapes.take, gather * (left ? .45 : .8))
    return mixed(pose, rolling, ease((t - rollStart) / .2) * ease((45.9 - t) / .25))
  }
  const load = pressure(t)
  if (load > 0) {
    const rightAbove = (t - kneadStart) % (4 * beat) < 2 * beat
    return mixed(pose, shapes.squeeze, load * (rightAbove === (side === 'R') ? 1 : .42))
  }
  return pose
}
