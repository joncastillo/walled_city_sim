import * as T from 'three'
import { box, rod, paint } from '../../../../engine/objects'
import { person, mixShapes, HAND_SHAPES, type HandShape, type PersonName } from '../people'
import { poseHand } from '../people/finger-play'
import { between, loose, pinch } from '../people/holds'
import { routine, type Action } from '../routine'

const wave = (t: number, speed: number, size: number) => Math.sin(t * speed) * size

// Feet at zero, facing -Z. The barber works on a head at `work`, in the barber's own space.
function barberDay(work: T.Vector3): Action[] {
  const { x, y, z } = work
  return [
    { name: 'roll', seconds: [5, 9], often: 3, pose(t, p) {
      p.right.set(x + .07 + wave(t, 2.3, .012), y + .07 + wave(t, 3.1, .016), z + .1)
      p.left.set(x - .08, y + .05 + wave(t, 1.7, .01), z + .1 + wave(t, 2.3, .01))
      p.lean = -.12; p.nod = -.34; p.look = wave(t, .6, .08); p.gripLeft = .5; p.gripRight = .62
    } },
    { name: 'comb', seconds: [4, 7], often: 2, pose(t, p) {
      const stroke = (t * .62) % 1
      p.right.set(x + .11, y + .13 - .2 * stroke, z + .07 + .05 * Math.sin(stroke * Math.PI))
      p.left.set(x - .09, y + .09, z + .11)
      p.lean = -.09; p.nod = -.28; p.look = .1; p.gripLeft = .35; p.gripRight = .7
    } },
    { name: 'inspect', seconds: [3, 5], often: 1.4, pose(t, p) {
      p.right.set(.25, 1.08, -.2); p.left.set(-.22, 1.02, -.2)
      p.turn = .12; p.lean = .04; p.nod = -.1; p.look = .28 * Math.sign(Math.sin(t * 1.3)); p.gripRight = .7
    } },
    { name: 'rest', seconds: [4, 8], often: 1.2, pose(t, p) {
      p.right.set(.27, .86, -.02); p.left.set(-.2, 1.02, -.1)
      p.turn = -.25; p.nod = .02; p.look = -.5 + wave(t, .5, .25); p.gripLeft = .55
    } },
    { name: 'wipe', seconds: [3, 5], pose(t, p) {
      p.right.set(.05 + wave(t, 6, .035), 1.1, -.29); p.left.set(-.05 - wave(t, 6, .02), 1.07, -.29)
      p.turn = -.35; p.nod = -.36; p.gripLeft = .6; p.gripRight = .6
    } },
  ]
}

// The keeper sits with a ledger to the left and a cash box to the right.
const keeperDay: Action[] = [
  { name: 'write', seconds: [6, 11], often: 3, pose(t, p) {
    p.right.set(-.15 + .05 * ((t * .35) % 1) + wave(t, 13, .004), .95, -.42 + wave(t, 9, .004))
    p.left.set(-.31, .94, -.4)
    p.lean = -.16; p.nod = -.42; p.look = .16; p.gripRight = .72; p.gripLeft = .12
  } },
  { name: 'count', seconds: [4, 7], often: 1.5, pose(t, p) {
    p.left.set(-.06, 1.02, -.34); p.right.set(.05 + wave(t, 5, .03), 1.04 + wave(t, 5, .012), -.34)
    p.lean = -.08; p.nod = -.36; p.gripLeft = .6; p.gripRight = .55
  } },
  { name: 'watch', seconds: [4, 8], often: 1.6, pose(t, p) {
    p.left.set(-.2, .95, -.4); p.right.set(.17, .95, -.4)
    p.lean = -.03; p.look = .42 + wave(t, .45, .4); p.nod = -.04; p.gripLeft = p.gripRight = .25
  } },
  { name: 'think', seconds: [3, 6], pose(t, p) {
    p.left.set(-.14, .95, -.36); p.right.set(.045, 1.19, -.235 + wave(t, 2, .006))
    p.lean = -.1; p.look = -.2; p.nod = -.12 + wave(t, .7, .05); p.gripRight = .7
  } },
  { name: 'stretch', seconds: [2.5, 4], often: .6, pose(t, p) {
    p.left.set(-.24, .8, -.2); p.right.set(.24, .8, -.2)
    p.lean = .1; p.nod = .16; p.look = wave(t, 1.1, .35)
  } },
]

export function worker(seated: boolean, work = new T.Vector3(0, 1.3, -.58), name: PersonName = seated ? 'keeper' : 'barber', face?: string) {
  const self = person(name,
    seated ? { top: '#6f8b80', bottom: '#4a4650', face } : { top: '#e6dfcf', bottom: '#37353a', rolled: true, face })
  const { model, bones } = self
  const day = routine(seated ? keeperDay : barberDay(work))
  const height = bones.hips.position.y, hips = seated ? .665 : height - .012
  bones.hips.position.set(0, hips, seated ? .04 : 0)
  for (const side of ['L', 'R'] as const) {
    const out = side === 'L' ? -1 : 1
    if (seated) {
      bones[`hip${side}`].rotation.set(1.42, out * -.1, 0)
      bones[`knee${side}`].rotation.x = -1.35
      bones[`ankle${side}`].rotation.x = -.07
    } else {
      bones[`hip${side}`].rotation.set(.09, 0, out * .035)
      bones[`knee${side}`].rotation.x = -.18
      bones[`ankle${side}`].rotation.x = .09
    }
  }
  const tool = new T.Group()
  bones.handR.add(tool)
  // The pen or comb is pinched between thumb and first finger, and hung from where the tips really meet.
  const hold = pinch(self, 'R', seated ? .011 : .009), at = between(self, 'R', hold)
  const index = self.jointsIn('R', 'index', hold), little = self.jointsIn('R', 'little', hold)
  const thumbward = index[0].clone().sub(little[0]).normalize()
  if (seated) {
    // The barrel runs back over the hollow between thumb and first finger; the nib stands clear of the tips.
    const web = index[0].clone().addScaledVector(thumbward, .016)
    const along = at.clone().sub(web).normalize()
    rod(tool, at.clone().addScaledVector(along, -.095).toArray(), at.clone().addScaledVector(along, .022).toArray(), .004, '#1b3037', 9)
    rod(tool, at.clone().addScaledVector(along, .022).toArray(), at.clone().addScaledVector(along, .034).toArray(), .0015, '#c8b068', 6)
    // The middle finger lies under the barrel.
    const middle = self.jointsIn('R', 'middle', hold)
    const support = at.clone().addScaledVector(along, -.008)
    // Offset the pad centre from the shaft by the barrel and fingertip radii (hand.ts).
    const radius = .004 + .23 * middle[0].distanceTo(middle[1])
    const outward = middle[3].clone().sub(support).projectOnPlane(along).normalize()
    Object.assign(hold, self.fingerTo('R', 'middle', support.addScaledVector(outward, radius), hold))
  } else {
    // Held by the end of its back, the teeth hanging the way the fingers point.
    const comb = new T.Group(), teeth = new T.Vector3(0, -1, 0).projectOnPlane(thumbward).normalize()
    comb.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3().crossVectors(teeth, thumbward), thumbward, teeth.clone().negate()))
    comb.position.copy(at)
    tool.add(comb)
    box(comb, [0, .058, 0], [.006, .15, .011], paint('#382c23'))
    for (let i = 0; i < 17; i++) box(comb, [0, .002 + i * .008, -.016], [.003, .0028, .024], paint('#382c23'))
  }

  const eye = new T.Vector3(), left = new T.Vector3(), right = new T.Vector3()
  // Fit the picking fingers once on the right rig. poseHand mirrors the thumb and fan.
  const pick = pinch(self, 'R', seated ? .012 : .015)
  let shown = loose(1)
  let attending = false, greeting = 0, close = false
  const talk: Action = { name: 'talk', seconds: [1, 1], pose(t, p) {
    // Open the right hand on some phrases and let it settle between them.
    const lift = self.talking ? Math.max(0, Math.sin(t * 1.9)) * .13 : 0
    if (seated) { p.left.set(-.22, .95, -.38); p.right.set(.17, .96 + lift, -.4) }
    else { p.left.set(-.2, 1.02, -.16); p.right.set(.24, 1.02 + lift, -.26) }
    p.lean = -.06; p.gripLeft = .3; p.gripRight = .25 + lift
  } }

  function update(t: number, dt: number, target: T.Vector3) {
    model.worldToLocal(eye.copy(target))
    const near = eye.lengthSq() < 1.9 ** 2
    // Look up when someone arrives, then return to work.
    if (near && !close) greeting = 2.6
    close = near
    greeting -= dt
    const watch = attending || (greeting > 0 && eye.z < .3)
    const pose = day.update(dt, attending ? talk : undefined)
    const toward = T.MathUtils.clamp(Math.atan2(-eye.x, -eye.z), attending ? -2 : -1.1, attending ? 2 : 1.1)
    const breath = Math.sin(t * 1.5)
    const turn = attending ? toward * .5 : pose.turn
    bones.torso.rotation.y = T.MathUtils.damp(bones.torso.rotation.y, turn, 4, dt)
    bones.torso.rotation.x = pose.lean + breath * .006
    bones.torso.rotation.z = seated ? 0 : .018 * Math.sin(t * .37)
    if (!seated) bones.hips.position.x = .012 * Math.sin(t * .37)
    const look = (watch ? toward : pose.look) - bones.torso.rotation.y * (watch ? 1 : 0)
    const nod = watch ? -.05 + (self.talking ? .04 * Math.sin(t * 3.1) : 0) : pose.nod
    bones.neck.rotation.y = T.MathUtils.damp(bones.neck.rotation.y, look * .4, 5, dt)
    bones.head.rotation.y = T.MathUtils.damp(bones.head.rotation.y, look * .6, 5, dt)
    bones.neck.rotation.x = T.MathUtils.damp(bones.neck.rotation.x, nod * .4, 5, dt)
    bones.head.rotation.x = T.MathUtils.damp(bones.head.rotation.x, nod * .6 - pose.lean * .5, 5, dt)
    model.updateMatrixWorld(true)
    self.reach('L', model.localToWorld(left.copy(pose.left)))
    self.reach('R', model.localToWorld(right.copy(pose.right)))
    // The working hand keeps its pinch. The other follows the action: flat on the page, picking at notes or a
    // curl of hair, spread in a stretch, and otherwise loose.
    const doing = attending ? 'talk' : day.doing, resting = loose(seated ? 6 : 2, t)
    const flat = mixShapes(HAND_SHAPES.flat, resting, .4)
    // Let the outside fingers cradle the notes or hair while thumb and index close.
    const picking = doing === 'count' || doing === 'roll'
    const other: HandShape = doing === 'write' || doing === 'watch' ? flat
      : picking ? mixShapes({ ...resting, ring: pick.ring, little: pick.little }, pick,
        doing === 'count' ? .8 + .2 * Math.sin(t * 5) : .75 + .2 * Math.sin(t * 3.1))
      : doing === 'comb' || doing === 'wipe' ? flat
      : doing === 'stretch' ? { ...HAND_SHAPES.flat, spread: .12 }
      : mixShapes(resting, HAND_SHAPES.wrapThin, pose.gripLeft * .35)
    shown = mixShapes(shown, other, 1 - Math.exp(-7 * Math.min(dt, .5)))
    poseHand(self, 'L', shown)
    self.shape('R', hold)
    self.update(t, dt)
  }
  return { model, update, person: self, attend(on: boolean) { attending = on } }
}
