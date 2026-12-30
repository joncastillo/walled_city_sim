import * as T from 'three'
import { person, mixShapes, HAND_SHAPES, type Clothes, type PersonName } from '../people'
import { fingerPlay } from '../people/finger-play'
import { loose } from '../people/holds'
import { routine, type Action } from '../routine'

const wave = (t: number, speed: number, size: number) => Math.sin(t * speed) * size

// Hands are in the worker's own space: feet at the origin, facing -Z, metres.
export const trades = {
  // Chops and trims at a block about 0.65 m high, half a metre ahead.
  butcher: [
    { name: 'chop', seconds: [6, 11], often: 3, pose(t, p) {
      const stroke = Math.max(0, Math.sin(t * 4.2))
      p.right.set(.16, .78 + .3 * stroke, -.5 - .03 * stroke)
      p.left.set(-.14, .7, -.46)
      p.lean = -.32 - .06 * stroke; p.nod = -.4; p.look = .05; p.gripRight = .9 - .09 * stroke; p.gripLeft = .6
    } },
    { name: 'trim', seconds: [4, 8], often: 2, pose(t, p) {
      p.right.set(.12 + wave(t, 3, .07), .74, -.46)
      p.left.set(-.18, .72 + wave(t, 2, .02), -.42)
      p.lean = -.36; p.nod = -.45; p.gripRight = .75; p.gripLeft = .7
    } },
    { name: 'turn the meat', seconds: [3, 5], pose(t, p) {
      p.left.set(-.3, .8 + wave(t, 2, .05), -.5); p.right.set(.3, .78, -.5)
      p.lean = -.28; p.nod = -.3; p.turn = wave(t, 1.2, .12); p.gripLeft = p.gripRight = .7
    } },
    { name: 'wipe brow', seconds: [2, 4], often: .8, pose(t, p) {
      p.right.set(.09, 1.52, -.14); p.left.set(-.2, .95, -.25)
      p.lean = .03; p.look = -.4; p.nod = .1; p.gripRight = .4
    } },
  ] as Action[],
  // Bent over a bike on a stand or the floor, half a metre ahead and low.
  mechanic: [
    { name: 'wrench', seconds: [5, 9], often: 3, pose(t, p) {
      const pull = (t * .9) % 1
      p.right.set(.12 + .08 * pull, .5, -.5); p.left.set(-.1, .46, -.46)
      p.lean = -.55; p.nod = -.3; p.look = .05; p.gripRight = .73 + .2 * Math.sin(Math.PI * pull); p.gripLeft = .65
    } },
    { name: 'pump', seconds: [4, 7], often: 2, pose(t, p) {
      const push = .5 + .5 * Math.sin(t * 3)
      p.right.set(.08, .95 - .25 * push, -.4); p.left.set(-.04, .45, -.38)
      p.lean = -.45; p.nod = -.35; p.gripRight = .72 + .17 * push; p.gripLeft = .7
    } },
    { name: 'spin the wheel', seconds: [3, 5], pose(t, p) {
      p.left.set(-.2, .62, -.44); p.right.set(.12 + wave(t, 5, .05), .36, -.5)
      p.lean = -.5; p.nod = -.2; p.look = wave(t, 1, .1); p.gripLeft = .5
      p.gripRight = .5 + .32 * Math.cos(t * 5)
    } },
    { name: 'wipe hands', seconds: [3, 5], often: 1.2, pose(t, p) {
      p.right.set(.05 + wave(t, 6, .04), 1.05, -.3); p.left.set(-.06 - wave(t, 6, .03), 1.03, -.3)
      p.lean = -.1; p.nod = -.2; p.look = .3; p.gripLeft = p.gripRight = .5
    } },
  ] as Action[],
}

// A tradesman at work. Keeps to one place and looks up when someone comes near.
export function laborer(name: PersonName, trade: keyof typeof trades, clothes: Clothes = {}) {
  const self = person(name, clothes)
  const { model, bones } = self
  const day = routine(trades[trade]), height = bones.hips.position.y
  bones.hips.position.set(0, height - .02, 0)
  for (const side of ['L', 'R'] as const) {
    const out = side === 'L' ? -1 : 1
    bones[`hip${side}`].rotation.set(.35, 0, out * .05)
    bones[`knee${side}`].rotation.x = -.45
    bones[`ankle${side}`].rotation.x = .1
  }
  const eye = new T.Vector3(), left = new T.Vector3(), right = new T.Vector3()
  let greeting = 0, near = false, listening = false
  const fingers = fingerPlay(self)
  function update(t: number, dt: number, target: T.Vector3) {
    model.worldToLocal(eye.copy(target))
    const close = eye.lengthSq() < 2.2 ** 2
    if (close && !near) greeting = 2.4
    near = close
    greeting -= dt
    const watch = listening || (greeting > 0 && eye.z < .3)
    const pose = day.update(dt)
    const toward = T.MathUtils.clamp(Math.atan2(-eye.x, -eye.z), -1.1, 1.1)
    bones.torso.rotation.y = T.MathUtils.damp(bones.torso.rotation.y, pose.turn, 4, dt)
    bones.torso.rotation.x = pose.lean + Math.sin(t * 1.6) * .008
    const look = watch ? toward : pose.look
    bones.neck.rotation.y = T.MathUtils.damp(bones.neck.rotation.y, look * .4, 5, dt)
    bones.head.rotation.y = T.MathUtils.damp(bones.head.rotation.y, look * .6, 5, dt)
    bones.head.rotation.x = T.MathUtils.damp(bones.head.rotation.x, (watch ? -.05 : pose.nod) * .6 - pose.lean * .5, 5, dt)
    model.updateMatrixWorld(true)
    self.reach('L', model.localToWorld(left.copy(pose.left)))
    self.reach('R', model.localToWorld(right.copy(pose.right)))
    const action = day.doing
    const { flatCarry, bowl, wrapThin, wrapThick, pinch } = HAND_SHAPES
    // Keep the supporting fingertips tucked at the block. Cup the palm to turn the cut.
    const support = action === 'chop' || action === 'trim' ? mixShapes(wrapThick, pinch, .55)
      : action === 'turn the meat' ? bowl
      : action === 'wipe hands' ? flatCarry
      : action === 'wipe brow' ? HAND_SHAPES.rest : wrapThick
    const working = action === 'pump' ? wrapThick
      : action === 'turn the meat' ? bowl
      : action === 'wipe brow' || action === 'wipe hands' ? flatCarry : wrapThin
    fingers('L', mixShapes(loose(3, t), support, pose.gripLeft), dt, 8)
    // Hook the first two fingers on the forward sweep, letting go on the return.
    if (action === 'spin the wheel') {
      const sweep = mixShapes(flatCarry, wrapThick, pose.gripRight)
      const free = loose(9, t)
      fingers('R', { ...sweep, ring: free.ring, little: free.little }, dt, 12)
    } else {
      fingers('R', mixShapes(loose(9, t), working, pose.gripRight), dt, 10)
    }
    self.update(t, dt)
  }
  return { name, model, person:self, update, attend(on:boolean) { listening = on } }
}

// Everyone hired is updated once a frame by the explore loop. Far workers sleep.
export const crew: ReturnType<typeof laborer>[] = []
export function hire(parent: T.Object3D, name: PersonName, trade: keyof typeof trades, clothes: Clothes, at: [number, number], yaw: number) {
  const worker = laborer(name, trade, clothes)
  worker.model.position.set(at[0], 0, at[1])
  worker.model.rotation.y = yaw
  parent.add(worker.model)
  worker.model.userData.live = true
  crew.push(worker)
  return worker
}
export function work(time: number, dt: number, at: T.Vector3) {
  for (const w of crew) {
    w.model.visible = w.model.getWorldPosition(spot).distanceToSquared(at) < 900
    if (w.model.visible) w.update(time, dt, at)
  }
}
const spot = new T.Vector3()
