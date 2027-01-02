import * as T from 'three'
import { stride as sample } from './stride'
import type { Bones } from '../people/skeleton'

// Mei's feet. A planted shoe is a point held still in the world: the hips travel over it, so it cannot slide
// at any speed, on a slope or in a turn. A lifted shoe is carried in her own frame and lands ahead of the hip.

// Metres from the ankle to the ground contact on the scaled shoe.
const toe = .099, heel = .025, toeOut = .064
const smooth = (x: number) => T.MathUtils.smoothstep(x, 0, 1)
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const up = new T.Vector3(0, 1, 0), ahead = new T.Vector3(0, 0, -1)

export type Pace = {
  speed: number // metres a second in her own scale, smoothed
  run: number // 0 walking, 1 running
  go: number // 0 standing, 1 in full stride
  stride: number // metres covered in one cycle of two steps
  support: number // part of the cycle each foot is down
  phase: number // left heel strikes at 0, right at .5
  turn: number // radians a second
  surge: number // metres a second squared
}

type Foot = {
  side: number, t: number, swing: boolean, timed: boolean, u: number, t0: number, dur: number
  plant: T.Vector3, yaw: number // where it stands, in the world
  pitch: number, ankle: T.Vector3, out: number // as drawn, in her frame
  from: T.Vector3, fromPitch: number, fromOut: number, to: T.Vector3
}

export function gait(model: T.Object3D, bones: Bones, sole: number) {
  // Legs scaled for her build are shorter than the bones measure, and step shorter.
  const leg = bones.hipL.scale.y, thigh = bones.kneeL.position.length() * leg, shin = bones.ankleL.position.length() * leg
  const span = thigh + shin - .002
  const feet: Foot[] = [-1, 1].map(side => ({
    side, t: 0, swing: false, timed: false, u: 0, t0: 0, dur: .2,
    plant: new T.Vector3(), yaw: 0, pitch: 0, ankle: new T.Vector3(), out: -side * toeOut,
    from: new T.Vector3(), fromPitch: 0, fromOut: 0, to: new T.Vector3(),
  }))
  const pace: Pace = { speed: 0, run: 0, go: 0, stride: .7, support: .6, phase: 0, turn: 0, surge: 0 }
  const last = new T.Vector3(), here = new T.Vector3(), step = new T.Vector3(), course = new T.Vector3()
  const facing = new T.Quaternion(), unturn = new T.Quaternion(), v = new T.Vector3()
  let started = false, still = true, yaw = 0, slope = 0

  const toWorld = (local: T.Vector3, out: T.Vector3) => model.localToWorld(out.copy(local))
  const toLocal = (world: T.Vector3, out: T.Vector3) => model.worldToLocal(out.copy(world))
  const home = (f: Foot, out: T.Vector3) =>
    out.set(bones[f.side < 0 ? 'hipL' : 'hipR'].position.x * (.96 - (.27 + .18 * pace.run) * pace.go), 0, 0)

  // The ankle over a sole point, tipped about the heel (toes up) or the ball of the foot (heel up).
  function ankleOver(ground: T.Vector3, out: number, pitch: number, target: T.Vector3) {
    const d = pitch < 0 ? toe : -heel
    const along = d - d * Math.cos(pitch) - sole * Math.sin(pitch)
    return target.set(ground.x - Math.sin(out) * along, ground.y - d * Math.sin(pitch) + sole * Math.cos(pitch),
      ground.z - Math.cos(out) * along)
  }

  function reset() {
    for (const f of feet) {
      f.swing = f.timed = false
      f.t = f.u = 0
      f.pitch = 0
      toWorld(home(f, v), f.plant)
      f.yaw = yaw - f.side * toeOut
      f.out = -f.side * toeOut
      ankleOver(home(f, v), f.out, 0, f.ankle)
    }
    pace.speed = pace.run = pace.go = pace.turn = pace.surge = pace.phase = slope = 0
    still = true
  }

  function lift(f: Foot, timed: boolean, dur = .2) {
    f.swing = true
    f.timed = timed
    f.u = 0
    f.t0 = Math.min(.9, f.t)
    f.dur = dur
    f.from.copy(f.ankle)
    f.fromPitch = f.pitch
    f.fromOut = f.out
  }

  // Call after the model has been moved. speed is only needed where she walks on the spot, as in the preview.
  function update(dt: number, speed: number) {
    const d = Math.min(dt, .1)
    model.updateWorldMatrix(true, false)
    const scale = model.getWorldScale(v).y
    model.getWorldQuaternion(facing)
    unturn.copy(facing).invert()
    v.copy(ahead).applyQuaternion(facing)
    const heading = Math.atan2(-v.x, -v.z)
    model.getWorldPosition(here)
    if (!started || here.distanceTo(last) > .6) {
      yaw = heading
      last.copy(here)
      started = true
      reset()
    }
    if (d <= 0) return
    step.copy(here).sub(last)
    last.copy(here)
    const rise = step.y
    step.y = 0
    let travel = step.length() / scale
    // Walking on the spot: the ground moves back under her instead.
    if (speed > .2 && travel < speed * d * .1) {
      travel = speed * d
      step.copy(ahead).applyQuaternion(facing).multiplyScalar(travel * scale)
      for (const f of feet) f.plant.sub(step)
    }
    const raw = travel / d
    const before = pace.speed
    pace.speed = T.MathUtils.damp(pace.speed, raw, 14, d)
    pace.surge = T.MathUtils.damp(pace.surge, (pace.speed - before) / d, 12, d)
    pace.turn = T.MathUtils.damp(pace.turn, wrap(heading - yaw) / d, 12, d)
    yaw = heading
    if (travel > 1e-4) {
      course.copy(step).applyQuaternion(unturn).setY(0).normalize()
      slope = T.MathUtils.damp(slope, T.MathUtils.clamp(rise / (travel * scale), -.8, .8), 14, d)
    }
    const moving = raw > .06
    pace.go = smooth((pace.speed - .02) / .8)
    pace.run = T.MathUtils.smoothstep(pace.speed, 1.54, 2.55)
    // Two steps per cycle. Blend from double support at a walk to flight at a run.
    const walk = Math.min(1.09, .43 + .45 * pace.speed), sprint = Math.min(2.1, .87 + .32 * pace.speed)
    // Climbing needs a short step with more of the reach on the uphill side.
    const grade = T.MathUtils.clamp(slope / .65, -1, 1), steep = Math.abs(grade)
    pace.stride = T.MathUtils.lerp(walk, sprint, pace.run) * span / .5 * (1 - .26 * steep)
    pace.support = T.MathUtils.lerp(.566 - .048 * steep, .314, pace.run)
    const { stride, support, run, go } = pace
    const reach = support * stride * (.423 - .066 * run + .14 * grade) * Math.min(1, pace.speed / .45)

    let first: Foot | undefined
    if (moving && still) {
      // Set off with the trailing foot, part way through its swing so the first step is short.
      first = feet.reduce((a, b) => toLocal(b.plant, v).dot(course) < toLocal(a.plant, step).dot(course) ? b : a)
      pace.phase = (.7 - (first.side < 0 ? 0 : .5) + 1) % 1
    }
    still = !moving
    if (moving) {
      let advance = travel / stride
      // On a change of stride, phase must still agree with the foot on the
      // ground. Otherwise a long running step can become a very deep lunge.
      if (!first) {
        const stance = feet.find(f => !f.swing && f.t < .5)
        if (stance) {
          const offset = toLocal(stance.plant, v).sub(home(stance, step))
          const progress = (reach - offset.dot(course)) / stride
          const error = progress - stance.t - advance
          // A sudden change of direction must not extend an already long step.
          const slack = T.MathUtils.smoothstep(.36 - offset.length(), 0, .11)
          advance += T.MathUtils.clamp(error * (1 - Math.exp(-26 * d)), -.42 * advance * slack, .78 * advance)
        }
      }
      pace.phase = (pace.phase + advance) % 1
    }

    const strike = T.MathUtils.lerp(.18 - .15 * steep + .18 * Math.min(0, grade), .07, run) * go
    for (const f of feet) {
      const was = f.t
      f.t = (pace.phase + (f.side < 0 ? 0 : .5)) % 1
      const other = feet[f.side < 0 ? 1 : 0]
      if (!f.swing) {
        const at = toLocal(f.plant, v)
        const off = Math.hypot(at.x - home(f, step).x, at.z)
        const twist = Math.abs(wrap(f.yaw - yaw + f.side * toeOut))
        if (f === first) lift(f, false)
        else if (moving && f.t >= support) {
          lift(f, false)
          f.t0 = support
        }
        // A foot left too far behind, crossed over or wrung round by a turn takes a quick step of its own.
        else if ((off > .38 + .035 * run || twist > 1.1 || at.x * f.side < -.03) && (!other.swing || off > .41 || twist > 1.8))
          lift(f, true, .16)
      } else if (!f.timed && !moving) {
        // Start from the visible pose. Changing the target in mid-flight snaps the foot backwards.
        lift(f, true, .16 + .07 * (1 - f.u))
      }
      if (f.swing) {
        if (f.timed) f.u = Math.min(1, f.u + d / f.dur)
        else f.u = f.t < was - .5 ? 1 : Math.max(f.u, (f.t - f.t0) / (1 - f.t0))
        const u = f.u
        // Account for the distance already covered since contact within this frame.
        const past = moving && !f.timed && u === 1 ? stride * f.t : 0
        const ahead = moving ? reach - past : 0
        home(f, f.to).addScaledVector(course, ahead)
        f.to.y = slope * ahead
        const land = ankleOver(f.to, -f.side * toeOut, moving ? strike : 0, step)
        const s = smooth(u)
        const arc = f.timed ? s : u + sample('travel', u, run)
        f.ankle.copy(f.from).lerp(land, arc)
        // Keep a little clearance in mid-swing, then ease the sole onto
        // the ground. A sine arc alone drops fastest just before contact.
        const toeClearance = Math.sin(Math.PI * u)
        const settle = T.MathUtils.lerp(toeClearance ** 2, toeClearance, run)
        // The raised heel already has a pose from stance. Fade in swing
        // clearance and pitch so the trailing knee does not snap at toe-off.
        const release = T.MathUtils.lerp(smooth(u / .19), 1, run)
        const clearance = f.timed ? .022 * settle
          : Math.max(0, sample('heel', u, run)) * (.047 + .114 * run) * (.4 + .6 * go) * release
        f.pitch = T.MathUtils.lerp(f.fromPitch, moving ? strike : 0, s)
        if (!f.timed) f.pitch += (.68 - .14 * run) * go * sample('toe', u, run) * release
        const soleHeight = sole * Math.cos(f.pitch) - (f.pitch < 0 ? toe : -heel) * Math.sin(f.pitch)
        const floor = slope * f.ankle.dot(course) + soleHeight
        f.ankle.y = Math.max(floor + .006 * settle, T.MathUtils.lerp(f.from.y, land.y, s) + clearance)
        f.out = f.fromOut + wrap(-f.side * toeOut - f.fromOut) * s
        if (u >= 1) {
          f.swing = false
          toWorld(f.to, f.plant)
          f.yaw = yaw - f.side * toeOut
          f.ankle.copy(land)
          f.pitch = moving ? strike : 0
        }
      } else {
        const q = Math.min(1, f.t / support)
        // Spread the supporting heel's rise over more of the stance.
        const heelDown = strike * (1 - smooth(q / T.MathUtils.lerp(.29, .22, run)))
        const pushStart = T.MathUtils.lerp(.42, .54, run)
        const push = (.52 + .31 * run) * go * smooth((q - pushStart) / (1 - pushStart))
        const roll = heelDown - push
        f.out = wrap(f.yaw - yaw)
        const at = toLocal(f.plant, v)
        // Keep the heel raised if a wall or key release stops her mid-stride.
        const behind = Math.cos(f.out) * at.z + Math.sin(f.out) * at.x
        const trailing = -.9 * T.MathUtils.smoothstep(behind, .14, .39)
        f.pitch = T.MathUtils.damp(f.pitch, moving ? roll : trailing, moving ? 74 : 22, d)
        at.y = T.MathUtils.clamp(at.y, -.25, .25)
        ankleOver(at, f.out, f.pitch, f.ankle)
      }
    }
    // Stopped: bring the feet under her one at a time.
    if (!moving && feet.every(f => !f.swing)) {
      let worst: Foot | undefined, most = 1
      for (const f of feet) {
        const at = toLocal(f.plant, v)
        const error = Math.max(at.distanceTo(home(f, step)) / .07, Math.abs(wrap(f.yaw - yaw + f.side * toeOut)) / .3)
        if (error > most) { worst = f; most = error }
      }
      if (worst) lift(worst, true, .24)
    }
  }

  // How high the hips may ride and still let each foot reach its place.
  const joint = new T.Vector3()
  function ceiling(hips: T.Object3D, base: number) {
    let height = base
    for (const f of feet) {
      const weight = f.swing ? smooth((f.u - .6) / .4) : 1
      joint.copy(bones[f.side < 0 ? 'hipL' : 'hipR'].position).applyQuaternion(hips.quaternion)
      const flat = Math.hypot(hips.position.x + joint.x - f.ankle.x, hips.position.z + joint.z - f.ankle.z)
      const limit = f.ankle.y + Math.sqrt(Math.max(0, span * span - flat * flat)) - joint.y
      height = Math.min(height, T.MathUtils.lerp(base, Math.min(base, limit), weight))
    }
    return Math.max(height, base - .17)
  }

  const to = new T.Vector3(), pole = new T.Vector3(), bendAxis = new T.Vector3()
  const x = new T.Vector3(), y = new T.Vector3(), z = new T.Vector3(), basis = new T.Matrix4()
  const chain = new T.Quaternion(), foot = new T.Quaternion(), tip = new T.Quaternion()
  // Two bone solve from the hips as posed, with the knee leading the way the foot points.
  function legs(hips: T.Object3D, targets?: T.Vector3[], weight = 0) {
    for (const f of feet) {
      const side = f.side < 0 ? 'L' : 'R'
      const hip = bones[`hip${side}`], knee = bones[`knee${side}`], ankle = bones[`ankle${side}`]
      to.copy(hip.position).applyQuaternion(hips.quaternion).add(hips.position)
      if (targets) to.negate().addScaledVector(f.ankle,1-weight).addScaledVector(targets[f.side<0 ? 0 : 1],weight)
      else to.subVectors(f.ankle, to)
      const length = T.MathUtils.clamp(to.length(), .1, thigh + shin - .001)
      to.normalize()
      const bend = Math.acos(T.MathUtils.clamp((length * length - thigh * thigh - shin * shin) / (2 * thigh * shin), -1, 1))
      const lead = Math.atan2(shin * Math.sin(bend), thigh + shin * Math.cos(bend))
      pole.copy(ahead).applyAxisAngle(up, T.MathUtils.clamp(f.out, -.9, .9) * .6)
      if (targets) pole.x+=f.side*weight*.52
      pole.addScaledVector(to, -pole.dot(to)).normalize()
      y.copy(to).multiplyScalar(-Math.cos(lead)).addScaledVector(pole, -Math.sin(lead))
      z.copy(to).multiplyScalar(Math.sin(lead)).addScaledVector(pole, -Math.cos(lead))
      x.crossVectors(y, z)
      chain.setFromRotationMatrix(basis.makeBasis(x, y, z))
      hip.quaternion.copy(hips.quaternion).invert().multiply(chain)
      knee.quaternion.setFromAxisAngle(bendAxis.set(1, 0, 0), -bend)
      chain.multiply(knee.quaternion)
      foot.setFromAxisAngle(up, f.out).multiply(tip.setFromAxisAngle(bendAxis.set(1, 0, 0), f.pitch))
      ankle.quaternion.copy(chain).invert().multiply(foot)
    }
  }

  return { pace, feet, update, ceiling, legs }
}
