// A person acting a looped take: the body follows NVIDIA MotionBricks frames (the layout of
// tools-project/keung-motion/bake.py), the feet are planted, the hands are solved on what they work and the head
// turns to what they look at. All positions are in the metres of the crew group that holds the people.
import * as T from 'three'
import type { Person } from '../../../../components/characters/people'
import { reach as solve, type Bones, type Side } from '../../../../components/characters/people/skeleton'
import { ease, hand, handTurn, holdOf, plant } from '../../../../components/characters/people/pose'
import type { Toddler } from './noodle2-child'

export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const UP = v(0, 1, 0)

// Every crew with a day of its own, for the game to run once a frame.
export type Day = { duration: number, seek(t: number): string, update(clock: number, dt: number, at: T.Vector3): void }
export const days: T.Object3D[] = []
export function runsDay(crew: T.Object3D, day: Day) {
  crew.userData.day = day
  days.push(crew)
}
// Their place is taken out of the scene.
export function endDays(root: T.Object3D) {
  root.traverse(one => { if (days.includes(one)) days.splice(days.indexOf(one), 1) })
}

// Where a hand works: a point, the way its fingers and palm face as the person sees them, and how closed it is.
// A null is a hand left to the take.
export type Grasp = { at: () => T.Vector3, f: T.Vector3, p: T.Vector3, grip: number } | null
export type Track = [number, Grasp][]
export const g = (at: () => T.Vector3, f: number[], p: number[], grip = .4): Grasp => ({ at, f: v(...f), p: v(...p), grip })
// Palm down over a thing, and palm in against the side of it.
export const over = (side: Side, at: () => T.Vector3, grip = .35) => g(at, [side === 'L' ? .25 : -.25, -.45, -1], [0, -1, .2], grip)
export const beside = (side: Side, at: () => T.Vector3, grip = .45) => g(at, [side === 'L' ? .2 : -.2, -.35, -1], [side === 'L' ? 1 : -1, -.2, 0], grip)

// Something a hand does on top of its track, by weight; a null grasp lets it hang.
export type Extra = { side: Side, grasp: Grasp, weight: number }

function follow(track: Track, t: number) {
  let i = 0
  while (i < track.length - 2 && t >= track[i + 1][0]) i++
  const [t0, a] = track[i], [t1, b] = track[i + 1]
  const span = Math.max(1e-3, t1 - t0), u = T.MathUtils.clamp((t - t0) / span, 0, 1)
  return { i, a, b, u, span, s: ease(u) }
}

// The share of the way from one key to the next at u (0 to 1), leaving at slope a and arriving at slope b.
const along = (u: number, a: number, b: number) => u * u * (3 - 2 * u) + a * u * (1 - u) * (1 - u) - b * u * u * (1 - u)

// flow: a hand carries its speed through a key it is only passing, and stops only where its track holds or turns back.
export function actor(crew: T.Group, who: Person | Toddler, table: number[][], flow = false) {
  // One frame of the take.
  function pose(t: number) {
    const f = Math.min(table.length - 2, Math.floor(t * 30)), s = Math.min(1, t * 30 - f)
    return table[f].map((x, c) => {
      const to = table[f + 1][c]
      // Headings wrap round.
      return c === 2 || c === 12 || c === 16 ? x + Math.atan2(Math.sin(to - x), Math.cos(to - x)) * s : x + (to - x) * s
    })
  }
  const { bones, model } = who
  model.position.set(0, 0, 0)
  model.rotation.set(0, 0, 0)
  bones.hips.rotation.set(0, 0, 0)
  bones.torso.rotation.set(0, 0, 0)
  crew.updateMatrixWorld(true)
  const height = (b: T.Object3D) => model.worldToLocal(b.getWorldPosition(v())).y
  const scale = model.getWorldScale(v()).y
  const hips = bones.hips.position.y - .012, sole = height(bones.ankleL) * scale + .012, thigh = bones.hipL.position.y
  const width = Math.abs(bones.hipL.position.x) * scale, reach = (bones.kneeL.position.length() + bones.ankleL.position.length()) * .99
  const arm = bones.elbowL.position.length() + bones.handL.position.length()

  const turn = new T.Quaternion(), turnB = new T.Quaternion(), turnAbout = new T.Quaternion(), crewTurn = new T.Quaternion()
  const toWorld = (p: T.Vector3) => crew.localToWorld(p)
  const crewYaw = () => new T.Euler().setFromQuaternion(crew.getWorldQuaternion(crewTurn), 'YXZ').y

  const self = {
    who, pose, root: pose(0),
    // A point beside, above and ahead of them where they stand now: (their right, up, ahead of them as -z).
    own: (x: number, y: number, z: number) => () => v(x, y, z).applyAxisAngle(UP, self.root[2]).add(v(self.root[0], 0, self.root[1])),
    // Where their palm holds a thing, in the world.
    palm: (side: Side) => bones[`hand${side}`].localToWorld(holdOf(side)),
    // Trunk, head and planted feet for the moment t. A child's arms are its own: only these carry over.
    // sink lowers the hips into a squat, and sway moves them to one side, before the feet are planted.
    stand(t: number, clock: number, sink = 0, sway = 0) {
      const r = self.root = pose(t)
      const [x, z, yaw, bob, lean, twist, roll, nod, look] = r
      model.position.set(x, 0, z)
      model.rotation.set(0, yaw, 0)
      const left = v(r[9], sole + r[11], r[10]), right = v(r[13], sole + r[15], r[14])
      let drop = 0
      for (const [ankle, s] of [[left, -1], [right, 1]] as const) {
        const flat = (x + s * width * Math.cos(yaw) - ankle.x) ** 2 + (z - s * width * Math.sin(yaw) - ankle.z) ** 2
        drop = Math.max(drop, (hips + bob + thigh) * scale - ankle.y - Math.sqrt(Math.max(.05, (reach * scale) ** 2 - flat)))
      }
      const breath = .006 * Math.sin(clock * 1.5 + x * 7)
      bones.hips.position.y = hips + bob - sink - Math.max(0, drop) / scale
      // Sideways shifts are added on top each frame, so start from the middle.
      bones.hips.position.x = sway
      bones.hips.position.z = -.14 * Math.min(0, lean)
      bones.torso.rotation.set(lean + breath, twist, roll)
      bones.neck.rotation.set(nod * .4, look * .4, 0)
      bones.head.rotation.set(nod * .6 - lean * .35, look * .6, 0)
      model.updateMatrixWorld(true)
      plant(bones, 'L', toWorld(left), r[12] + crewYaw())
      plant(bones, 'R', toWorld(right), r[16] + crewYaw())
      model.updateMatrixWorld(true)
    },
    // The hands go where their tracks say; flare adds to how far the elbows go out.
    arms(t: number, tracks: Record<Side, Track>, flare = 0, also?: Extra | Extra[], toddler = false) {
      const r = self.root, person = who as Person, yaw = r[2]
      const child = toddler ? who as Toddler : null
      crew.getWorldQuaternion(crewTurn)
      for (const [side, c] of [['L', 17], ['R', 20]] as const) {
        // Left to the take: the hand hangs where the generated wrist is, brought in to this person's arm length.
        const hung = v(r[c], r[c + 1], r[c + 2])
        hung.multiplyScalar(Math.min(1, arm * .97 / Math.max(.01, hung.length())))
        const shoulder = crew.worldToLocal(bones[`arm${side}`].getWorldPosition(v()))
        const fingers = hung.clone().normalize().lerp(v(0, -1, -.25), .4).normalize()
        const idle = hung.applyAxisAngle(UP, yaw).multiplyScalar(scale).add(shoulder)
        idle.add(fingers.clone().applyAxisAngle(UP, yaw).multiplyScalar(.08 * scale))
        const palm = v(side === 'L' ? 1 : -1, 0, .25)
        const place = (grasp: Grasp, at: T.Vector3, q: T.Quaternion) => {
          if (grasp) { at.copy(grasp.at()); q.copy(handTurn(side, grasp.f, grasp.p)) }
          else { at.copy(idle); q.copy(handTurn(side, fingers, palm)) }
          q.premultiply(turnAbout.setFromAxisAngle(UP, yaw))
          return grasp ? grasp.grip : .25
        }
        const track = tracks[side], { i, a, b, s: eased, u, span } = follow(track, t)
        const from = v(), to = v()
        const gripA = place(a, from, turn), gripB = place(b, to, turnB)
        const far = from.distanceTo(to)
        let s = eased, lift = Math.sin(Math.PI * s)
        if (flow) {
          // The speed it passes each end with, in metres a second.
          const before = v(), after = v(), scratch = new T.Quaternion()
          if (i > 0) place(track[i - 1][1], before, scratch); else before.copy(from)
          if (i + 2 < track.length) place(track[i + 2][1], after, scratch); else after.copy(to)
          const leg = to.clone().sub(from)
          const through = (into: T.Vector3, intoSpan: number, out: T.Vector3, outSpan: number) => {
            const x = into.length(), y = out.length()
            if (x < .015 || y < .015 || into.dot(out) <= 0) return v()
            const speed = Math.min(x / intoSpan, y / outSpan) * into.dot(out) / x / y
            return into.clone().divideScalar(intoSpan).add(out.clone().divideScalar(outSpan)).normalize().multiplyScalar(speed * 1.4)
          }
          const m0 = through(from.clone().sub(before), i > 0 ? track[i][0] - track[i - 1][0] : 1, leg, span).multiplyScalar(span)
          const m1 = through(leg, span, after.sub(to), i + 2 < track.length ? track[i + 2][0] - track[i + 1][0] : 1).multiplyScalar(span)
          const slope = (m: T.Vector3) => far < .015 ? 0 : Math.max(0, m.dot(leg)) / far / far
          s = along(u, slope(m0), slope(m1))
          lift = Math.sin(Math.PI * s) ** 2
          const base = from.clone().lerp(to, along(u, 0, 0))
          from.copy(base).addScaledVector(m0, u * (1 - u) * (1 - u)).addScaledVector(m1, -u * u * (1 - u))
        } else from.lerp(to, s)
        const grip = gripA + (gripB - gripA) * s
        // A hand that travels lifts over what is in the way.
        from.y += Math.min(.07, far * .14) * lift
        turn.slerp(turnB, s)
        // Something on top of the day, such as a wave to a passer-by.
        for (const extra of [also ?? []].flat()) if (extra.side === side && extra.weight > 0) {
          place(extra.grasp, to, turnB)
          from.lerp(to, extra.weight)
          turn.slerp(turnB, extra.weight)
        }
        turn.premultiply(crewTurn)
        // The elbow goes out as the hand comes up.
        const out = .55 + .35 * ease((from.y - 1.1) / .3) + flare
        if (child) {
          // The toddler's short arms take their own reach, wrist straight, aiming just short of the palm.
          bones[`hand${side}`].quaternion.identity()
          const at = toWorld(from), root = bones[`arm${side}`].getWorldPosition(v())
          // On its way from one place to another a hand does not pass through the shoulder, or the arm whips round.
          const off = at.clone().sub(root), least = .19 * scale
          if (off.length() < least) at.copy(root).addScaledVector(off.normalize(), least)
          // The elbow points back while the arm hangs and out to the side when it reaches: neither runs along the arm,
          // where a short arm would flip its elbow about.
          const hangs = ease((root.y - at.y) / Math.max(.01, root.distanceTo(at)) * 3.3 - 1.9), s_ = side === 'L' ? -1 : 1
          solve(bones as unknown as Bones, side, at.addScaledVector(root.clone().sub(at).normalize(), .06), v(s_ * (1 - .75 * hangs), -.35 * (1 - hangs), .4 + .6 * hangs))
          child.close(side, grip)
          continue
        }
        hand(bones, side, toWorld(from), turn, out, flow)
        person.close(side, grip)
        const thumb = bones[`thumb${side}`], rest = v(0, -.8, -.6).normalize()
        const meet = holdOf(side).add(v(0, 0, -.012)).sub(thumb.position).normalize()
        thumb.quaternion.identity().slerp(new T.Quaternion().setFromUnitVectors(rest, meet), Math.max(0, grip - .2))
      }
      bones.hips.updateMatrixWorld(true)
    },
    // Turns the head to a point, over what the take does.
    gaze(target: T.Vector3, weight: number, down = 0) {
      const r = self.root
      const dx = target.x - r[0], dz = target.z - r[1]
      const off = Math.atan2(-dx, -dz) - r[2] - bones.torso.rotation.y
      // Behind them the way to turn flips from one shoulder to the other: they let it go instead of snapping round.
      const aside = Math.atan2(Math.sin(off), Math.cos(off)), behind = T.MathUtils.clamp((Math.PI - Math.abs(aside)) / .35, 0, 1)
      const yaw = T.MathUtils.clamp(aside, -1.1, 1.1) * behind * weight
      const eyes = bones.head.getWorldPosition(v()), flat = Math.hypot(dx, dz)
      const pitch = T.MathUtils.clamp(Math.atan2(target.y - crew.worldToLocal(eyes).y, flat), -.7, .5) * weight + down
      bones.neck.rotation.set(bones.neck.rotation.x * (1 - weight) + pitch * .4, bones.neck.rotation.y * (1 - weight) + yaw * .4, 0)
      bones.head.rotation.set(bones.head.rotation.x * (1 - weight) + pitch * .6, bones.head.rotation.y * (1 - weight) + yaw * .6, bones.head.rotation.z)
    },
  }
  return self
}
