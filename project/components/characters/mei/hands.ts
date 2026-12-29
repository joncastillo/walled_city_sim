import * as T from 'three'
import { mixShapes, type HandShape, type Person } from '../people'
import type { Side } from '../people/skeleton'

// Mei's fingers: a child's loose curl at rest and walking, loose fists in a run, and the shapes she touches
// things with. Every finger differs a little, and the two hands are not alike.

const shape = (index: number[], middle: number[], ring: number[], little: number[], thumb: number[], spread = 0) =>
  ({ index, middle, ring, little, thumb, spread }) as HandShape

// hand.ts turns the left thumb the wrong way for a positive first value, so the left shapes carry their own thumb
// numbers, matched by where the thumb tip comes to against the knuckles of the right hand.
// Standing and walking forward.
const EASY = {
  L: shape([.26, .36, .2], [.42, .52, .28], [.56, .6, .32], [.62, .66, .34], [-.4, .75, .18, .24], .02),
  R: shape([.34, .42, .24], [.44, .5, .26], [.5, .56, .3], [.66, .62, .32], [.56, -.26, .2, .22], .01),
}
// The arm behind her: the hand trails and comes a little open.
const TRAILING = {
  L: shape([.1, .16, .08], [.19, .26, .13], [.28, .32, .16], [.34, .36, .18], [.2, .72, .12, .14], .06),
  R: shape([.14, .2, .1], [.2, .24, .12], [.25, .3, .15], [.37, .34, .17], [.46, -.19, .12, .14], .05),
}
// Running: a fist with nothing held tight, the thumb along the first finger.
const RUNNING = {
  L: shape([.9, 1.15, .65], [1.05, 1.28, .72], [1.18, 1.32, .74], [1.25, 1.32, .74], [-.5, .55, .2, .24]),
  R: shape([.98, 1.18, .68], [1.08, 1.25, .7], [1.14, 1.34, .76], [1.28, 1.3, .72], [.52, -.1, .22, .24]),
}

const NAMES = ['index', 'middle', 'ring', 'little'] as const

export function walkingHands(self: Person) {
  const now = { L: EASY.L, R: EASY.R }
  const wrist = { L: 0, R: 0 }, trail = { L: 0, R: 0 }
  // back: how far this arm is behind her, 0 to 1. run and rest: 0 to 1.
  function pose(side: Side, time: number, dt: number, back: number, run: number, rest: number) {
    const hand = self.bones[`hand${side}`], phase = side === 'L' ? 0 : 2.3
    let next = mixShapes(mixShapes(EASY[side], TRAILING[side], back), RUNNING[side], run)
    // The fingers are loose: they lag behind the turn of the wrist.
    const speed = dt > 0 ? T.MathUtils.clamp((hand.rotation.x - wrist[side]) / dt, -3, 3) : 0
    wrist[side] = hand.rotation.x
    trail[side] = T.MathUtils.damp(trail[side], speed, 9, Math.min(dt, .1))
    const loose = 1 - .75 * run
    // Now and then, standing, one finger stirs or the thumb brushes the first finger.
    const stir = Math.pow(Math.max(0, Math.sin(time * .47 + phase * 1.7)), 8) * rest
    const which = Math.floor((time * .47 + phase * 1.7) / (Math.PI * 2)) & 3
    NAMES.forEach((name, i) => {
      const drift = (.045 * Math.sin(time * (.83 + .17 * i) + i * 1.9 + phase) + .018 * Math.sin(time * 2.1 - i * .5 + phase)
        - trail[side] * .045 * (.6 + .2 * i) + (which === i ? .2 * stir : 0)) * loose
      const [a, b, c] = next[name]
      next[name] = [Math.max(0, a + drift * .7), Math.max(0, b + drift), Math.max(0, c + drift * .6)]
    })
    const [oppose, out, middle, last] = next.thumb
    const thumb = (.03 * Math.sin(time * .71 + phase + 1) + .07 * stir) * loose
    next = { ...next, thumb: [oppose + (side === 'L' ? -thumb : thumb), out, middle + thumb * .6, last + thumb] }
    now[side] = next
    self.shape(side, next)
  }
  // The shape a hand has now, for mixing into a gesture.
  return { pose, now }
}

/** How she touches a thing: a knob or tap turned between thumb and first finger, a knock, a brush of the hand. */
export type TouchKind = 'turn' | 'knock' | 'brush'
export const TOUCH: Record<TouchKind, { ready: HandShape, on: HandShape }> = {
  // Thumb and first finger open round the knob, the other fingers tucked out of the way, then closed on it.
  turn: {
    ready: shape([.35, .45, .25], [.95, 1.15, .6], [1.1, 1.25, .65], [1.2, 1.3, .65], [.6, .35, .1, .15]),
    on: shape([.75, .72, .42], [1.05, 1.2, .62], [1.18, 1.3, .66], [1.26, 1.32, .66], [.95, .12, .28, .4]),
  },
  // A loose fist, knuckles foremost.
  knock: {
    ready: shape([.75, 1.35, .7], [.8, 1.45, .75], [.95, 1.5, .78], [1.05, 1.5, .78], [.7, -.05, .3, .4]),
    on: shape([.95, 1.5, .85], [1, 1.6, .9], [1.15, 1.62, .9], [1.25, 1.6, .9], [.82, -.12, .38, .5]),
  },
  // Fingers long and nearly straight to stroke the cloth, the pads giving as they meet it.
  brush: {
    ready: shape([.06, .1, .05], [.1, .14, .07], [.16, .2, .1], [.24, .26, .13], [.1, .25, .05, .08], .09),
    on: shape([.2, .2, .1], [.22, .22, .11], [.26, .26, .13], [.34, .32, .16], [.2, .2, .1, .12], .07),
  },
}
// The turn shapes hold thumb and first finger about 2 cm apart at the tips when closed and 5.4 cm when ready.
const SPAN = shape([.2, .35, .25], [.9, 1.05, .55], [1.05, 1.2, .62], [1.15, 1.25, .62], [.6, .7, 0, .1])
/** The ready and closed shapes for a knob this many metres across: a key stays a pinch, a big dial opens the hand. */
export function turnShapes(across: number) {
  const wide = T.MathUtils.clamp((across - .01) / .034, 0, 1), { ready, on } = TOUCH.turn
  const approach = mixShapes(ready, SPAN, wide), grip = mixShapes(on, ready, wide)
  // On the test set the black cap stands only 6 mm proud of its wider skirt.
  // Turn the hand sideways so both pads reach the lip together. Keep the
  // loose fingers clear of the ribs as the wrist rolls.
  const dial = T.MathUtils.smoothstep(across, .026, .043)
  if (!dial) return { ready: approach, on: grip }
  const open = shape([.43, .7, .39], [.94, 1.07, .54], [1.07, 1.21, .6], [1.15, 1.27, .66], [.26, .46, .1, .12])
  const held = shape([.48, .79, .46], [1.03, 1.19, .61], [1.15, 1.29, .66], [1.23, 1.32, .69], [.35, .37, .13, .14])
  open.pinchYaw = held.pinchYaw = .8
  return { ready: mixShapes(approach, open, dial), on: mixShapes(grip, held, dial) }
}

/** Her hand before it sets out to touch something. */
export const relaxed = EASY.R
