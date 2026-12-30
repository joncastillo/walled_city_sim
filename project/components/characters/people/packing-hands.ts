// The packing table uses the same timed keys for the wrists and the individual fingers.
import * as T from 'three'
import { HAND_SHAPES, mixShapes, type HandShape, type Person } from '.'
import { idle, mirrored, pinchOf, poseHand } from './finger-play'
import type { Grip } from './hand-track'
import { ease, handTurn, holdOf, palmOf } from './pose'
import type { Side } from './skeleton'

export type PackingGrip = Grip & { shape?: HandShape }
export const fruitRadius = .0095

export function packingHands(self: Person, scoop: Side) {
  // Fit once in the right palm. Mirror both the fruit and the finger bends for the other worker.
  const palm = palmOf('R')
  const across = new T.Vector3(0, -1, 0).cross(palm).normalize()
  const centre = holdOf('R').addScaledVector(palm, .009)
  const fruit = [-1, 0, 1].map(i => centre.clone().addScaledVector(across, .021 * i))
  const open: HandShape = { ...HAND_SHAPES.flatCarry, thumb: [.35, .38, .1, .1] }
  const cup = self.wrap('R', p => Math.min(p.distanceTo(fruit[0]), p.distanceTo(fruit[1]), p.distanceTo(fruit[2])) - fruitRadius,
    { from: open, free: HAND_SHAPES.wrapThick })
  const pieces = fruit.map(p => mirrored(p.clone(), scoop))
  const pinch = (side: Side) => self.bones.grip1L ? pinchOf(self, side) : { at: holdOf(side), shape: HAND_SHAPES.pinch }
  const pinches = { L: pinch('L'), R: pinch('R') }

  // lay() targets the centre of the grip. Shift that target to land a specific part of the hand on the prop.
  function contact(side: Side, t: number, at: T.Vector3, fingers: T.Vector3, facing: T.Vector3,
    kind: 'pinch' | 'cup' | 'release', arc = 0): PackingGrip {
    const point = kind === 'pinch' ? pinches[side].at : pieces[1]
    const shape = kind === 'pinch' ? pinches[side].shape : kind === 'cup' ? cup : open
    const offset = holdOf(side).sub(point).applyQuaternion(handTurn(side, fingers, facing))
    return { t, w: 1, at: at.clone().add(offset), fingers, palm: facing, shape, curl: 0, arc }
  }

  // track() sorts these keys in place. Blend across the loop as well as between neighbouring holds.
  function pose(side: Side, keys: PackingGrip[], duration: number) {
    const shapes = keys.map(k => k.shape ?? mixShapes(open, HAND_SHAPES.wrapThick, Math.min(1, k.curl / .8)))
    return (time: number) => {
      const clock = time % duration
      let i = keys.length - 1
      while (i > 0 && keys[i].t > clock) i--
      if (clock < keys[0].t) i = keys.length - 1
      const j = (i + 1) % keys.length
      const span = (keys[j].t - keys[i].t + duration) % duration || duration
      const weight = ease(((clock - keys[i].t + duration) % duration) / span)
      const shape = (k: number) => keys[k].w ? shapes[k] : idle(time, side)
      poseHand(self, side, mixShapes(shape(i), shape(j), weight))
    }
  }
  return { pieces, contact, pose }
}
