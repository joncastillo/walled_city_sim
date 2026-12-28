import * as T from 'three'
import { satchel } from './satchel'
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
  const groom = lead ? hair(model, bones, schoolbag) : undefined
  const drape = lead ? outfit(model) : undefined
  const leg = bones.hipL.scale.y, thigh = bones.kneeL.position.length() * leg, shin = bones.ankleL.position.length() * leg
  const stand = body.position.y + .004
  // Ankle height above the ground, plus the small drop from hips to leg joints.
  const sole = stand - thigh - shin - .002
  let pack: T.Group | null = null
  if (schoolbag) {
    const back = joint(torso, 0, body.position.y - model.worldToLocal(torso.getWorldPosition(new T.Vector3())).y, .018)
    pack = satchel(back)
  }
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
    const { go: weight, run, phase, support, turn, surge, speed: travel } = feet.pace
    const d = Math.min(dt, .1)
    for (let left = d; left > 0; left -= 1 / 120) {
      const h = Math.min(left, 1 / 120)
      leanRate += (110 * (T.MathUtils.clamp(surge * .022, -.13, .13) - lean) - 11 * leanRate) * h
      lean += leanRate * h
    }
    bank = T.MathUtils.damp(bank, T.MathUtils.clamp(turn * travel * .008, -.06, .06), 8, d)
    const angle=(phase-support*.5)*Math.PI*2
    const drive=Math.sin(angle)*weight
    // Over the standing foot at mid stance, and the left foot leads at the start of the cycle.
    const over = Math.cos(angle) * weight
    const lead = Math.cos(phase * Math.PI * 2) * weight
    const rest = 1 - weight
    // Standing, she moves her weight from one leg to the other and never quite holds still.
    const sway = (Math.sin(time * .83) + .45 * Math.sin(time * 1.91 + 1.3)) * rest
    const breath = Math.sin(2.1 * time)

    body.position.set(-.019 * over * (1 - .7 * run) + .013 * sway, height, -.012 * lean / .13)
    body.rotation.set(0, -(.085 + .045 * run) * lead, -(.04 - .015 * run) * over - .022 * sway + bank * .4, 'YXZ')
    // Highest over the standing leg when walking, lowest there when running.
    const base = stand - .0035 - (.024 + .035 * run) * weight - Math.abs(lean) * .09 + .002 * breath * rest
      + T.MathUtils.lerp(.017, -.028, run) * Math.cos(2 * angle) * weight
    height = T.MathUtils.damp(height, base, 30, d)
    height = Math.min(height, feet.ceiling(body, height))
    body.position.y = height

    torso.rotation.set(-.049-.027*weight-.19*run-lean*weight-lean*.6*rest,
      -body.rotation.y + .07 * lead, -body.rotation.z * .85 + bank * .6, 'YXZ')
    // Her neck stands up from the shoulders and the head balances on it. With the neck left at rest it leaned
    // forward and the head hung in front of her chest. In a run the neck shares the look ahead with the head.
    // All three turns are set: a talk (game/dialogue/chat.ts) turns both as well, and the tilt it left added up every
    // frame until her head hung off her shoulders.
    neck.rotation.set(.16+.05*run,0,0)
    head.rotation.set(-.074+.055*run+.018*Math.sin(2*angle)*weight,.065*Math.sin(time*1.4)-torso.rotation.y*.75,0)
    torso.scale.setScalar(.95*(1+.004*Math.sin(2.1*time)))
    if(pack){
      pack.rotation.z=-.038*drive-.021
      pack.position.y=-.004+(.006+.009*run)*Math.cos(2*angle-.7)*weight
      pack.position.z=.008*weight*Math.sin(2*angle)
    }
    self.update(time,dt)
    feet.legs(body)
    for (const { side, s, arm, elbow, hand } of limbs) {
      // Each arm swings from the shoulder against the leg on its side; the forearm and hand follow behind.
      const swing = s * Math.cos((phase - .03) * Math.PI * 2) * weight
      const after = s * Math.cos((phase - .12) * Math.PI * 2) * weight
      arm.rotation.x = .04 + .08 * run + (.34 + .34 * run) * swing - .1 * lean / .13 + .022 * sway * s + .012 * breath * rest
      arm.rotation.z = s * (.115 + .045 * run + .012 * breath * rest + .03 * Math.abs(bank) / .06)
      arm.rotation.y = s * (.03 + .22 * run * Math.max(0, after))
      elbow.rotation.x = .24 + .07 * weight + 1.03 * run + (.2 + .2 * run) * after + .03 * sway * s
      hand.rotation.x = .06 * rest - .14 * (swing - after)
      hand.rotation.z = -s * .05
      // The curl opens as the arm goes back, a moment behind the swing.
      hands.pose(side, time, dt, T.MathUtils.clamp(-after, 0, 1) * (1 - run), run * weight, rest)
    }
    groom?.(time, dt, air)
  }
  return { model, animate, person: self, gait: feet, hands }
}
