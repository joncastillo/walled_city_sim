import * as T from 'three'
import { satchel } from './satchel'
import { stride } from './stride'
import { gait } from './gait'
import { hair } from './hair'
import { outfit } from './clothes'
import { walkingHands } from './hands'
import { person } from '../people'
import type { XYZ } from '../../../../engine/objects'

const red = '#c94835', blue = '#304962'
function joint(parent: T.Object3D, ...pos: XYZ) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(...pos)
  return g
}
// The stock body is long in the leg for her age. Shorter legs and arms, a smaller trunk and a larger head make a
// child of about 1.19 m (owner, 2026-12-26). Each limb is scaled whole, from its top joint, so that its cloth goes
// with it; the walk reads the legs' scale (gait.ts).
function childBuild(model: T.Object3D, bones: ReturnType<typeof person>['bones']) {
  const legs = .8, arms = .88
  model.updateMatrixWorld(true)
  const top = model.worldToLocal(bones.hipL.getWorldPosition(new T.Vector3())).y
  for (const side of ['L', 'R'] as const) {
    bones[`hip${side}`].scale.setScalar(legs)
    bones[`arm${side}`].scale.setScalar(arms)
  }
  // The feet come back down to the floor.
  bones.hips.position.y -= top * (1 - legs)
  bones.torso.scale.multiplyScalar(.95)
  // Keep the jaw close to the collar without stretching the skin at the nape.
  bones.head.position.y -= .009
  bones.head.scale.multiplyScalar(1.13)
  model.updateMatrixWorld(true)
}
// Feet at the origin, facing -Z. The hips carry the gait.
export function mei({ shirt = red, shorts = blue, schoolbag = true, lead = true } = {}) {
  const self = person('mei', { top: shirt, bottom: shorts, face: lead ? 'mei' : undefined })
  const { model, bones } = self
  const { hips: body, torso, neck, head } = bones
  childBuild(model, bones)
  const drape = lead ? outfit(model) : undefined
  const leg = bones.hipL.scale.y, thigh = bones.kneeL.position.length() * leg, shin = bones.ankleL.position.length() * leg
  const stand = body.position.y + .004
  // Ankle height above the ground, plus the small drop from hips to leg joints.
  const sole = stand - thigh - shin - .0015
  let pack: T.Group | null = null
  if (schoolbag) {
    const back = joint(torso, 0, body.position.y - model.worldToLocal(torso.getWorldPosition(new T.Vector3())).y, .018)
    pack = satchel(back)
    pack.name = 'schoolbag'
  }
  const groom = lead ? hair(model, bones, pack) : undefined
  const limbs = [-1, 1].map(s => {
    const side = s < 0 ? 'L' as const : 'R' as const
    const arm = bones[`arm${side}`]
    return { side, s, arm, elbow: bones[`elbow${side}`], hand: bones[`hand${side}`] }
  })
  const feet = gait(model, bones, sole)
  const hands = walkingHands(self)
  // Her trunk rocks on as she starts and stops: a lightly damped spring, and a dip that takes the shock.
  let lean = 0, leanRate = 0, height = stand, bank = 0
  function animate(time: number, dt: number, speed: number, air?: XYZ) {
    feet.update(dt, speed)
    drape?.(dt, feet.pace, air)
    const { go: weight, run, phase, turn, surge, speed: travel } = feet.pace
    const d = Math.min(dt, .1)
    for (let left = d; left > 0; left -= 1 / 120) {
      const h = Math.min(left, 1 / 120)
      leanRate += (110 * (T.MathUtils.clamp(surge * .022, -.13, .13) - lean) - 11 * leanRate) * h
      lean += leanRate * h
    }
    bank = T.MathUtils.damp(bank, T.MathUtils.clamp(turn * travel * .008, -.06, .06), 8, d)
    const at = (key: Parameters<typeof stride>[0]) => stride(key, phase, run) * weight
    const rest = 1 - weight
    // Standing, she moves her weight from one leg to the other and never quite holds still.
    const sway = (Math.sin(time * .83) + .45 * Math.sin(time * 1.91 + 1.3)) * rest
    const breath = Math.sin(2.1 * time)

    // Let the pelvis and chest travel together as weight passes to the
    // front leg. Spread the shift across early stance instead of dipping on contact.
    const supportPhase = (phase % .5) * 2
    const transfer = T.MathUtils.smootherstep(supportPhase, 0, .24)
      * (1 - T.MathUtils.smootherstep(supportPhase, .32, .82)) * weight * (1 - run)
    body.position.set(at('shift') + .011 * sway, height, -.008 * lean / .13 - .009 * transfer)
    body.rotation.set(0, at('yaw'), at('roll') - .02 * sway + bank * .4, 'YXZ')
    // Keep a slight knee bend on a walk. Running needs a deeper drop
    // to accept the load, while the reach limit still keeps either foot planted.
    const base = stand - .005 - T.MathUtils.lerp(.012, .056, run) * weight - Math.abs(lean) * .055 + .002 * breath * rest
      + (.012 + .021 * run) * at('rise')
    // Weight shifts smoothly onto the other leg as the trailing heel lifts.
    const target = T.MathUtils.damp(height, base, 26 + 34 * run, d)
    height = Math.min(height + (.37 + .46 * run) * d, feet.ceiling(body, target))
    body.position.y = height

    const pitch = -.043 - .078 * weight - .153 * run + at('lean') - lean * (.6 + .4 * weight) - .028 * transfer
    torso.rotation.set(pitch, at('turn') - body.rotation.y, at('bank') + bank * .6 - body.rotation.z, 'YXZ')
    // Share the counter-rotation across the neck and head. A glance during dialogue
    // may override these rotations after the locomotion pass.
    const gaze = .045 * Math.sin(time * 1.32) - at('turn') + T.MathUtils.clamp(turn * .034, -.15, .15)
    neck.rotation.set(.146 + .018 * weight + .06 * run, gaze * .36, -.35 * at('bank'))
    head.rotation.set(-.079 + .012 * weight + .074 * run + at('gaze') - .48 * at('lean'), gaze * .64, -.42 * at('bank') - bank * .4)
    torso.scale.setScalar(.95 * (1 + .003 * breath))
    if (pack) {
      pack.rotation.z = -.021 + at('yaw') * .25
      pack.position.y = -.004 + (.006 + .009 * run) * stride('rise', (phase + .94) % 1, run) * weight
      pack.position.z = .008 * at('rise')
    }
    self.update(time, dt)
    feet.legs(body)
    for (const { side, s, arm, elbow, hand } of limbs) {
      // Both arms sample the same motion half a cycle apart. Retarget the
      // world-space arm angle relative to the already leaning chest.
      const t = (phase + (s > 0 ? .5 : 0)) % 1
      const swing = stride('arm', t, run), bend = stride('bend', t, run)
      const after = stride('arm', (t + .94) % 1, run)
      arm.rotation.set(
        (.04 + .018 * sway * s + .009 * breath) * rest + (swing - pitch) * weight - lean * .44,
        s * (.03 + run * (.16 + .12 * swing)), s * (.118 * rest + stride('spread', t, run) * weight + .32 * Math.abs(bank)),
      )
      elbow.rotation.x = (.24 + .03 * sway * s) * rest + bend * weight
      hand.rotation.x = .06 * rest + (after - swing) * .35 * weight
      hand.rotation.z = -s * .05
      hands.pose(side, time, dt, T.MathUtils.clamp(-after * 2.4, 0, 1) * weight * (1 - run), run * weight, rest)
    }
    groom?.(time, dt, air)
  }
  return { model, animate, person: self, gait: feet, hands }
}
