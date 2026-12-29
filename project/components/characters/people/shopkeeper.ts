// The Wah Sing keeper on their stool behind the counter: writes up the accounts, counts coins, works the abacus,
// takes tea, reads the paper, fans and stretches, and looks up at whoever comes in. The body comes from
// shopkeeper-motion.json (tools/motion/gestures.py); the small work of the hands and the things
// they pick up are laid over it here. The ledger, abacus and paper are part of the shop model.
import * as T from 'three'
import { HAND_SHAPES, mixShapes, person, rod, type HandShape } from '.'
import { holdAt, lookAt, player, wayBlend, type Clip, type Way, type Ways } from './clip'
import { palmFan } from './palm-fan'
import { fingerPlay, idle, inModel, lipsOf, mirrored, pinchOf, placeHand, turnOf, turnRound } from './finger-play'
import { handTurn, holdOf, palmOf } from './pose'
import motion from './shopkeeper-motion.json'
import plan from './shopkeeper-plan.json'

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }
const top = .922

// An idle hand lies palm down: the way its fingers point, the way the palm faces and the height its grip keeps,
// just clear of the ledger (.94) for the left, the bare counter for the right and the beads of the abacus.
const flatL: Way = [[.4, -.12, -.9], [.05, -1, .15], .983], flatR: Way = [[-.4, -.12, -.9], [-.05, -1, .15], .966]
const beads = (x: number): Way => [[.12 * x, -.55, -.83], [0, -.83, .55], .982]
const rests: Ways = {
  gaze: { L: flatL, R: flatR }, abacus: { L: beads(1), R: beads(-1) },
  think: { L: flatL }, cup: { L: flatL }, sip: { L: flatL }, paper: { L: flatL }, fanUp: { L: flatL }, fan: { L: flatL },
}

const solid = (color: string, roughness = .6) => new T.MeshStandardMaterial({ color, roughness })
function part(to: T.Object3D, geometry: T.BufferGeometry, material: T.Material, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(x, y, z)
  to.add(mesh)
  return mesh
}

function teacup() {
  const g = new T.Group(), china = solid('#e8e4d6', .3)
  china.side = T.DoubleSide
  part(g, new T.CylinderGeometry(.033, .024, .055, 18, 1, true), china, 0, .03)
  part(g, new T.CircleGeometry(.024, 18).rotateX(-Math.PI / 2), china, 0, .003)
  part(g, new T.CircleGeometry(.03, 18).rotateX(-Math.PI / 2), solid('#6b3f1d', .2), 0, .046)
  part(g, new T.TorusGeometry(.0335, .0018, 6, 24).rotateX(Math.PI / 2), solid('#31598a', .35), 0, .05)
  return g
}

// The right-hand page of the newspaper, hinged on the fold at its origin, for turning over.
function newsPage() {
  const canvas = document.createElement('canvas')
  canvas.width = 96
  canvas.height = 144
  const c = canvas.getContext('2d')!
  c.fillStyle = '#d9d5c8'
  c.fillRect(0, 0, 96, 144)
  c.fillStyle = '#4c4a46'
  c.fillRect(8, 8, 80, 12)
  for (let x = 8; x < 88; x += 28) for (let y = 28; y < 136; y += 5) c.fillRect(x, y, 24, 2)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const page = new T.PlaneGeometry(.13, .12, 8, 1).rotateX(-Math.PI / 2).translate(.065, 0, 0)
  const g = new T.Group()
  part(g, page, new T.MeshStandardMaterial({ map, roughness: .9, side: T.DoubleSide }))
  return g
}

function fountainPen() {
  const g = new T.Group()
  part(g, new T.CylinderGeometry(.0048, .0048, .11, 8), solid('#1b3037', .3), 0, .015)
  part(g, new T.ConeGeometry(.0042, .02, 8).rotateX(Math.PI), solid('#b99a4e', .3), 0, -.05)
  return g
}

export function wahSingKeeper() {
  const self = person('clerk', { top: '#6f8b80', bottom: '#4a4650', face: 'wahsing-keeper' })
  const group = new T.Group()
  group.add(self.model)
  const cup = teacup(), fan = palmFan(), pen = fountainPen()
  const gold = solid('#b58b45', .35)
  gold.metalness = .6
  const disc = new T.CylinderGeometry(.013, .013, .0036, 16)
  const coins = Array.from({ length: 9 }, () => part(self.model, disc, gold))
  // The takings, counted through once a round.
  const tints = [solid('#b9605a', .85), solid('#8fa58a', .85)]
  const half = .075, thickness = .00045, pitch = thickness + .0001
  const slip = new T.BoxGeometry(2 * half, thickness, .078)
  // The deal reverses the order. Keep the visible colours continuous across the loop.
  const notes = Array.from({ length: 10 }, (_, i) => part(self.model, slip, tints[Math.min(i, 9 - i) % 2]))
  const wad = new T.Vector3(-.205, top + .135, -.215)
  const pile = new T.Vector3(-.108, top + pitch / 2, -.365)
  const parked = pile.clone().setX(-.136)
  const stackHeight = (notes.length - 1) * pitch
  const bottom = new T.Vector3(), stack = new T.Vector3(), lay = new T.Quaternion()
  const level = new T.Quaternion(), centre = new T.Vector3(), tilt = new T.Quaternion()
  const page = newsPage()
  self.model.add(cup, fan, pen, page)
  // Where the fold of the newspaper lies on the counter.
  const fold = new T.Vector3(.16, top + .006, -.6)
  const clip = player(self, motion as Clip, plan)
  const beats = motion.beats
  const at = (name: string) => beats.findIndex(x => x.name === name)
  // A little loose change lies in a heap.
  const heap = coins.map((_, i) => new T.Vector3(.012 + .022 * Math.cos(i * 2.4) * Math.sqrt(i / 3), top + .002 + (i % 3) * .002, -.415 + .022 * Math.sin(i * 2.4) * Math.sqrt(i / 3)))
  const cupAt = new T.Vector3(.055, top, -.405), fanAt = new T.Vector3(-.01, top + .012, -.5), penAt = new T.Vector3(-.2, top + .014, -.47)
  const p = new T.Vector3(), q = new T.Vector3()
  coins.forEach((coin, i) => coin.position.copy(heap[i]))
  let attention = 0
  // The dealing waits this long for the pen to be laid down and the wad to be taken up.
  const lead = .7, each = (beats[at('count')].hold - 1.4 - lead) / notes.length
  // How far over the page is, at so many seconds into the reading.
  const turning = 1.6
  const turned = (held: number) => ease((held - (beats[at('paper')].hold - turning)) / 1.1)

  // The tall sweet jar stands by the right hand: carry the hand up and over it where the forearm would cross it.
  const jar = new T.Vector3(.2, 1.12, -.46), elbow = new T.Vector3(), near = new T.Vector3(), arm = new T.Line3()
  let clear = 0
  function overJar(hand: T.Vector3, dt: number) {
    // The elbow is where the last frame left it; fingers reach a little past the palm.
    self.model.worldToLocal(self.bones.elbowR.getWorldPosition(elbow))
    arm.start.set(elbow.x, jar.y, elbow.z)
    arm.end.set(hand.x, jar.y, hand.z - .03)
    const off = arm.closestPointToPoint(jar, true, near).distanceTo(jar)
    // Up and over in one sweep: a hand does not drop the moment it is past.
    const need = Math.max(0, jar.y + .14 - hand.y) * ease((.16 - off) / .06)
    clear = Math.max(need, T.MathUtils.damp(clear, need, 9, dt))
    hand.y += clear
  }

  // --- The hands. Shapes are made for the right hand (finger-play.ts mirrors them for the left).
  const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
  const play = fingerPlay(self)
  const open: HandShape = { ...mixShapes(HAND_SHAPES.flat, HAND_SHAPES.rest, .45), thumb: [.45, .45, .05, .1], spread: .08 }
  // The pen between thumb and first finger, resting on the middle one.
  const pinch = pinchOf(self, 'R')
  const tripod = (() => {
    const apart = self.jointsIn('R', 'thumb', HAND_SHAPES.pinch)[3].sub(self.jointsIn('R', 'index', HAND_SHAPES.pinch)[3]).normalize().multiplyScalar(.008)
    const two = self.fingerTo('R', 'index', pinch.at.clone().sub(apart), self.fingerTo('R', 'thumb', pinch.at.clone().add(apart), pinch.shape))
    return self.fingerTo('R', 'middle', pinch.at.clone().addScaledVector(apart, -.8).add(v(0, -.014, 0)), two)
  })()
  const round = (out: number, radius: number) => {
    const at = holdOf('R').addScaledVector(palmOf('R'), out), along = self.curl.R.clone().multiplyScalar(.07)
    return { at, shape: self.wrap('R', rod(at.clone().sub(along), at.clone().add(along), radius), { from: { ...HAND_SHAPES.flat, thumb: [.7, .3, 0, 0] } }) }
  }
  const inCup = round(.043, .033), inFan = round(.016, .012)
  const reader = self.jointsIn('R', 'index', 'point')[3]
  // Notes lie on the left palm and out along its flat fingers, with the thumb brought over to hold them down.
  // The flat fingers make a plane turned a little from the palm the other poses are set by (the little finger
  // stands higher than the first), so the wad is laid on that plane.
  const under = v(.98, 0, -.2).normalize()
  const wadIn = v(0, -.1, -.004).addScaledVector(under, .009)
  const flatHand: HandShape = { index: [0, 0, 0], middle: [0, 0, 0], ring: [0, 0, 0], little: [0, 0, 0], thumb: [.3, .4, .1, .1], spread: .02 }
  // Follow the diminishing stack with the thumb. Solve the two limits only once.
  const thumbOn = (height: number) => {
    const tip = wadIn.clone().addScaledVector(under, height + .007).add(v(0, .024, -.028))
    return self.fingerTo('R', 'thumb', mirrored(tip, 'L'), flatHand)
  }
  const full = thumbOn(stackHeight), empty = thumbOn(0)
  const taking = pinchOf(self, 'L')
  const press: HandShape = { ...HAND_SHAPES.point, index: [.26, .34, .17], middle: [1.14, 1.38, .72], spread: .055 }
  const pad = self.jointsIn('R', 'index', press)[3], stop = mirrored(pad.clone(), 'L')
  const radius = self.bones.tips1R ? .23 * self.bones.tips1R.position.length() : .008
  const pressing = handTurn('R', v(-.8, -.52, -.3), v(.5, -.85, 0))
  const bracing = handTurn('L', v(.8, -.52, -.3), v(-.5, -.85, 0))
  const noteIn = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(v(0, -1, 0), under, v(0, -1, 0).cross(under)))

  // How each hand is turned for its work, in his own space.
  const writing = handTurn('R', v(-.3, -.35, -.89).normalize(), v(-.6, -.8, .05).normalize())
  const penAxis = v(.3, .7, .64).normalize().applyQuaternion(writing.clone().invert())
  const pointing = handTurn('R', v(-.3, -.5, -.81).normalize(), v(-.1, -.85, .52).normalize())
  const turningPage = handTurn('R', v(-.35, -.45, -.82).normalize(), v(-.75, -.65, .1).normalize())
  // The wad's plane uppermost.
  const holdingWad = handTurn('L', v(.72, .12, -.68).normalize(), v(.05, 1, .15).normalize()).multiply(new T.Quaternion().setFromUnitVectors(under, palmOf('L')))
  const carried = holdingWad.clone().multiply(noteIn)
  const takingWad = handTurn('L', v(.55, -.55, -.63).normalize(), v(.3, -.75, .6).normalize())
  const dealing = handTurn('R', v(-.75, -.45, -.48).normalize(), v(-.35, -.85, .4).normalize())
  const loose = mixShapes(pinch.shape, open, .32)
  const fanLying = turnRound(self, v(0, 0, -1), v(-1, -.15, 0))
  const fanning = turnRound(self, v(0, 1, .05), v(-.55, 0, .83))
  const cupping = turnRound(self, v(0, 1, 0), v(-.75, 0, .66))

  const lips = lipsOf(self), upX = v(1, 0, 0)
  const penRest = new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2, 0, 1.1)), penLies = v(0, 1, 0).applyQuaternion(penRest)
  const penPick = penAt.clone().addScaledVector(penLies, -.025)
  const flatFan = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0)), upright = new T.Quaternion()
  const tq = new T.Quaternion(), tq2 = new T.Quaternion(), tp = new T.Vector3(), tp2 = new T.Vector3(), tp3 = new T.Vector3()
  const rightAt = new T.Vector3(), leftAt = new T.Vector3()
  const blend = wayBlend(self.model, rests), flat = new T.Quaternion(), aims = { L: leftAt, R: rightAt }
  const n = beats.length, before = (i: number) => beats[(i + n - 1) % n]
  const writes = (b: typeof beats[number]) => b.pose === 'write' || b.name === 'gaze'

  function update(time: number, dt: number, watcher: T.Vector3) {
    self.model.updateMatrixWorld(true)
    self.model.worldToLocal(p.copy(watcher))
    const near = Math.hypot(p.x, p.z) < 2.8 && p.z < -.3
    attention = T.MathUtils.damp(attention, near ? 1 : 0, 3, dt)
    const now = clip.apply(time, (now, left, hand) => {
      const t = now.t, held = t - now.travel, { bones } = self
      // How fully this step's work is under way.
      const work = ease(held / .4) * ease((now.travel + now.hold - t) / .4)
      const on = (palm: T.Vector3, bone: T.Object3D, x: number, y: number, z: number, weight: number) =>
        palm.lerp(self.model.worldToLocal(bone.localToWorld(q.set(x, y, z))), weight)
      const settled = ease((t - now.travel * .4) / .6) * ease((now.travel + now.hold - t + .3) / .5)
      if (now.pose === 'write') {
        // Along the line, small strokes, a lift back to the margin.
        const line = (Math.max(0, held) / 2.3) % 1, back = ease((line - .86) / .14)
        hand.x += (.1 * Math.min(line / .86, 1) * (1 - back) - .03) * work
        hand.y += (.02 * Math.sin(back * Math.PI) + .0025 * Math.sin(t * 17)) * work
        hand.z += (.006 * Math.sin(t * 11) + .012 * Math.floor(Math.max(0, held) / 2.3)) * work
      }
      if (now.pose === 'abacus') {
        // Flick a few beads, move along a rod, stop to read the sum.
        const busy = work * ease(Math.sin(held * 1.9) * 2 + 1.1)
        hand.x += (.045 * Math.sin(held * 1.15) + .012 * Math.sin(t * 9) * busy) * work
        hand.z += .022 * Math.sin(t * 12) * busy
        hand.y += .014 * Math.abs(Math.sin(t * 6)) * busy
      }
      if (now.pose === 'think') {
        on(hand, bones.chin, .02, -.075, .01, settled)
        hand.y += .006 * Math.sin(t * 5) * work
        left.y += .012 * Math.max(0, Math.sin(t * 9)) * work
      }
      if (now.pose === 'fan') {
        const wave = Math.sin(t * 9) * work
        hand.z += .035 * wave
        hand.y += .012 * wave
      }
      if (now.pose === 'stretch') {
        on(left, bones.head, -.2, .42, -.04, settled)
        on(hand, bones.head, .2, .42, -.04, settled)
      }
      overJar(hand, dt)
      rightAt.copy(hand)
      leftAt.copy(left)
    }, (now, poles) => {
      // Lay the idle hands on what is under them. A hand at its work is placed after this, and takes over.
      const s = ease(now.t / Math.max(.3, now.travel)), last = before(now.index).pose
      for (const side of ['L', 'R'] as const) {
        const { y, rest } = blend(last, now.pose, s, side, flat)
        if (rest <= .001) continue
        // Small lifts laid on the clip still show over a hand that keeps a height.
        const clipY = ((plan.poses as Record<string, { L?: number[], R?: number[] }>)[now.pose]?.[side] ?? plan.base[side])[1]
        tp.copy(aims[side]).setY(y + Math.max(0, aims[side].y - clipY - .004))
        holdAt(self, side, self.model.localToWorld(tp), flat, rest, poles[side])
      }
    })
    const i = now.index, t = now.t, beat = beats[i], last = before(i), held = t - now.travel
    // The head runs along each line with the finger, and follows the page across.
    if (now.pose === 'paper') {
      const reading = now.hold - turning, line = (Math.max(0, held) / 2.1) % 1
      const work = ease(held / .4) * ease((now.travel + now.hold - t) / .4)
      const yaw = held < reading ? .09 - .18 * (ease(line / .85) - ease((line - .85) / .15)) : -.14 + .34 * turned(held)
      self.bones.head.rotateY(yaw * work)
      self.bones.head.rotateX(-.04 * ease(Math.sin(held * 3) * 3) * work)
    }
    self.model.updateMatrixWorld(true)
    let shapeL = idle(time, 'L', now.pose === 'write' ? .45 : 1), shapeR = idle(time, 'R')

    // The pen: taken up off the ledger for the accounts, and laid back where it was.
    const inRun = writes(beat), ran = writes(last)
    let penOn = 0, penHand = 0
    if (inRun || ran) {
      // penHand: how far the arm is given to the pen. penOn: how far the pen has left the ledger for the fingers.
      const begins = inRun && !ran, ends = !inRun && ran
      penHand = begins ? ease(t / (now.travel * .75)) : ends ? 1 - ease((t - .55) / .4) : 1
      penOn = begins ? ease((t - now.travel * .9) / .4) : ends ? 1 - ease((t - .05) / .35) : 1
      const closed = begins ? ease((t - now.travel * .7) / .25) : ends ? 1 - ease((t - .4) / .2) : 1
      // The nib on the page, lifted clear while the keeper looks up.
      tp.set(rightAt.x - .005, top + .004 + (beat.name === 'gaze' ? .045 * ease(t / now.travel) * ease((now.travel + now.hold - t) / .5) : Math.max(0, rightAt.y - .97)), rightAt.z - .01)
      tp.addScaledVector(tp2.copy(penAxis).applyQuaternion(writing), .035)
      tp.lerpVectors(penPick, tp, penOn)
      placeHand(self, 'R', pinch.at, tp, writing, penHand, .75)
      if (penHand > 0) shapeR = mixShapes(mixShapes(shapeR, open, ease(penHand * 2)), tripod, closed)
    }

    // The cup: hand to it on the counter, up to the lips by its side, and down again.
    const sipping = i === at('sip'), cupBeat = i === at('cup') || sipping || i === at('cupDown')
    let cupHeld = false
    cup.position.copy(cupAt)
    cup.quaternion.identity()
    if (cupBeat) {
      const tip = sipping ? ease((t - now.travel * .9) / .5) * ease((now.travel + now.hold - t) / .4) : 0
      const lift = sipping ? ease(t / now.travel) : i === at('cupDown') ? 1 - ease(t / now.travel) : 0
      const reach = i === at('cup') ? ease(t / now.travel) : i === at('cupDown') ? 1 - ease((t - now.travel - .15) / .35) : 1
      cupHeld = sipping || i === at('cup') && t > now.travel + .12 || i === at('cupDown') && t < now.travel + .15
      tq.setFromAxisAngle(upX, .55 * tip)
      // The near edge of the rim comes to the lips.
      self.model.worldToLocal(self.bones.head.localToWorld(tp2.copy(lips)))
      tp2.sub(tp3.set(0, .027, .033).applyQuaternion(tq))
      tp.copy(cupAt).y += .03
      tp.lerp(tp2, lift)
      tq2.copy(tq).multiply(cupping)
      // It comes in open from the side and closes on the wall at the last.
      tp.addScaledVector(tp3.copy(palmOf('R')).applyQuaternion(cupping), -.045 * (1 - ease((reach - .75) / .25)))
      tp.y += .07 * Math.sin(Math.PI * Math.min(1, reach / .85))
      placeHand(self, 'R', inCup.at, tp, tq2, reach, .65 - .2 * lift)
      const closed = i === at('cup') ? ease((t - now.travel * .9) / .2) : i === at('cupDown') ? 1 - ease((t - now.travel - .08) / .2) : 1
      shapeR = mixShapes(mixShapes(shapeR, open, ease(reach * 2)), inCup.shape, closed)
      if (cupHeld) {
        inModel(self, 'R', inCup.at, tp)
        turnOf(self, 'R', upright).multiply(tq2.copy(cupping).invert())
        cup.quaternion.copy(upright)
        cup.position.copy(tp).sub(tp3.set(0, .03, 0).applyQuaternion(upright))
        // Off the counter and on to it again without a jump.
        const off = i === at('cup') ? 1 - ease((t - now.travel - .12) / .25) : i === at('cupDown') ? ease((t - now.travel + .1) / .25) : 0
        cup.position.lerp(cupAt, off)
        cup.quaternion.slerp(tq2.identity(), off)
      }
    }

    // The fan: taken by its handle where it lies, turned upright in the fist, worked, and put back.
    const fanBeat = i === at('fanUp') || i === at('fan') || i === at('fanDown')
    fan.position.copy(fanAt)
    fan.quaternion.copy(flatFan)
    if (fanBeat) {
      const up = i === at('fan') ? ease(t / now.travel) : i === at('fanDown') ? 1 - ease(t / now.travel) : 0
      const reach = i === at('fanUp') ? ease(t / now.travel) : i === at('fanDown') ? 1 - ease((t - now.travel - .15) / .35) : 1
      const fanOn = i === at('fan') || i === at('fanUp') && t > now.travel + .12 || i === at('fanDown') && t < now.travel + .15
      tq.copy(fanLying).slerp(fanning, up)
      if (i === at('fan')) tq.premultiply(tq2.setFromAxisAngle(upX, .4 * Math.sin(t * 9 - .8) * up * ease((now.travel + now.hold - t) / .4)))
      tp.copy(rightAt)
      tp.y += .03
      tp.lerp(fanAt, 1 - up)
      tp.y += .05 * Math.sin(Math.PI * Math.min(1, reach))
      placeHand(self, 'R', inFan.at, tp, tq, reach, .7)
      const closed = i === at('fanUp') ? ease((t - now.travel * .9) / .2) : i === at('fanDown') ? 1 - ease((t - now.travel - .08) / .2) : 1
      shapeR = mixShapes(mixShapes(shapeR, open, ease(reach * 2)), inFan.shape, closed)
      if (fanOn) {
        inModel(self, 'R', inFan.at, fan.position)
        turnOf(self, 'R', upright).multiply(tq2.copy(fanning).invert())
        fan.quaternion.copy(flatFan).slerp(upright, ease(up * 1.3))
      }
    }

    // The paper: the tip of the first finger under each line, then the page pinched by its edge and turned over.
    if (now.pose === 'paper') {
      const reading = now.hold - turning, along = Math.min(Math.max(0, held), reading)
      const line = (along / 2.1) % 1, count = Math.min(2, Math.floor(along / 2.1))
      const go = ease((held - reading + .5) / .5) * (1 - ease((held - now.hold + .5) / .5)), over = turned(held)
      const reach = ease(t / now.travel) * ease((now.travel + now.hold - t) / .45)
      tp.set(fold.x + .025 + .085 * (ease(line / .85) - ease((line - .85) / .15)), top + .011, fold.z - .02 + .02 * count)
      tp2.set(fold.x + .127 * Math.cos(over * Math.PI), top + .009 + .127 * Math.sin(over * Math.PI), fold.z + .045)
      tp.lerp(tp2, go)
      tp3.copy(reader).lerp(pinch.at, go)
      placeHand(self, 'R', tp3, tp, tq.copy(pointing).slerp(turningPage, go), reach, .9)
      shapeR = mixShapes(shapeR, mixShapes(HAND_SHAPES.point, pinch.shape, go), reach)
      // The other hand lies easy, holding the sheet down.
      shapeL = mixShapes(shapeL, HAND_SHAPES.flatCarry, reach)
    }
    const flip = now.pose === 'paper' ? turned(held) : 0
    page.visible = flip > 0 && flip < 1
    page.position.copy(fold).y += .004 * Math.sin(flip * Math.PI)
    page.rotation.set(0, 0, flip * Math.PI)

    if (now.pose === 'abacus') {
      // The first two fingers and the thumb flick the beads; the others stay curled out of the way.
      const busy = ease(held / .4) * ease((now.travel + now.hold - t) / .4) * ease(Math.sin(held * 1.9) * 2 + 1.1)
      const flick = .3 * Math.sin(t * 12) * busy
      shapeR = { ...HAND_SHAPES.pinch, index: [.45 + flick, .5 + flick, .3], middle: [.6 - .6 * flick, .7 - .4 * flick, .4], thumb: [.6 + .5 * flick, .2, .2, .25 + .4 * flick] }
    }
    if (now.pose === 'think') {
      // The first finger lies along the chin, tapping.
      const tap = .12 * Math.max(0, Math.sin(t * 5)) * ease(held / .4) * ease((now.travel + now.hold - t) / .4)
      shapeR = mixShapes(shapeR, { ...idle(time, 'R', 2), index: [.35 - tap, .55, .35] }, ease(t / now.travel))
    }
    if (now.pose === 'stretch') {
      const wide = ease(t / now.travel) * ease((now.travel + now.hold - t) / .6)
      const spread: HandShape = { index: [-.12, -.03, 0], middle: [-.08, 0, 0], ring: [-.05, .04, 0], little: [-.03, .08, .02], thumb: [0, .45, -.08, -.1], spread: .25 }
      shapeL = mixShapes(shapeL, spread, wide)
      shapeR = mixShapes(shapeR, spread, wide)
    }

    // Take the stack up once. Rotate it as a unit so the layers cannot cross.
    const counting = i === at('count'), counted = held - lead
    const finish = counted - each * notes.length
    const done = counting ? T.MathUtils.clamp(Math.floor(counted / each), 0, notes.length) : 0
    const lastNote = notes.length - 1
    const lift = counting ? ease((t - 1.35) / .45) : 0
    const brace = counting ? ease((finish + .04) / .44) : 0
    const slide = counting ? ease((finish - .48) / .48) : 0
    const release = counting ? ease((finish - 1.04) / .36) : 0
    stack.lerpVectors(pile, parked, slide)
    bottom.copy(parked)
    lay.identity()
    if (counting) {
      const reach = ease((t - .85) / .5) * (1 - release)
      const got = ease((t - 1.12) / .23)
      const grip = tp3.copy(taking.at).lerp(wadIn, lift).lerp(stop, brace)
      bottom.lerp(wad, lift)
      lay.slerp(carried, lift)
      tp.set(-.052, stackHeight + radius, 0).multiplyScalar(1 - lift).applyQuaternion(lay).add(bottom)
      tp.lerp(tp2.set(parked.x - half - radius, top + radius, parked.z), brace)
      tp.y += .035 * Math.sin(Math.PI * brace) + .045 * release
      tq.copy(takingWad).slerp(holdingWad, lift).slerp(bracing, brace)
      placeHand(self, 'L', grip, tp, tq, reach, .8)
      const remaining = 1 - T.MathUtils.clamp(counted / each / lastNote, 0, 1)
      const support = mixShapes(empty, full, remaining)
      const hold = mixShapes(taking.shape, support, lift)
      shapeL = mixShapes(shapeL, mixShapes(open, mixShapes(hold, press, ease(brace * 2)), got), reach)
      // Follow any wrist correction only once the outer corners have cleared the counter.
      const follow = ease((lift - .65) / .35)
      bottom.lerp(inModel(self, 'L', wadIn, tp), follow)
      lay.slerp(turnOf(self, 'L', tq).multiply(noteIn), follow)
    }

    // The same path drives the pinch and the sheet. Lift away from the thumb before
    // turning the paper level, then lower it flat onto the previously dealt notes.
    const deal = (n: number, move: number) => {
      tilt.copy(lay).slerp(level, ease((move - .12) / .56))
      centre.set(0, (lastNote - n) * pitch, 0).applyQuaternion(lay).add(bottom)
      const height = centre.y
      centre.lerp(stack, ease(move / .67))
      centre.y = T.MathUtils.lerp(height, stack.y + n * pitch, ease((move - .53) / .47))
      centre.y += .054 * Math.sin(Math.PI * move)
    }
    const phase = Math.max(0, counted / each - done)
    const move = ease((phase - .32) / .58)
    if (counting) {
      const reach = ease((t - 1.38) / .42) * (1 - release)
      const returning = done > 0 && phase < .32
      if (done === notes.length) deal(lastNote, 1)
      else if (returning) {
        // Return empty to the next sheet, one layer lower on the palm.
        const back = ease(phase / .32)
        deal(done, 0)
        centre.lerp(tp2.copy(stack).setY(stack.y + (done - 1) * pitch), 1 - back)
        centre.y += .045 * Math.sin(Math.PI * back)
        tilt.slerp(level, 1 - back)
      } else deal(done, move)
      rightAt.set(half - .006, radius, 0).applyQuaternion(tilt).add(centre)
      // Open the pinch, plant the index pad and push the pile against the waiting left finger.
      const plant = ease(finish / .4)
      tp.set(stack.x + .043, stack.y + stackHeight + thickness / 2 + radius, stack.z)
      rightAt.lerp(tp, plant)
      rightAt.y += .055 * (1 - lift) + .032 * Math.sin(Math.PI * plant) + .045 * release
      placeHand(self, 'R', tp3.copy(pinch.at).lerp(pad, plant), rightAt, tq.copy(dealing).slerp(pressing, plant), reach, .75)
      const close = ease((phase - .12) / .16) * (1 - ease((phase - .81) / .16))
      const grasp = mixShapes(loose, pinch.shape, done === notes.length ? 0 : close)
      shapeR = mixShapes(shapeR, mixShapes(grasp, press, ease(plant * 2)), reach)
    }
    notes.forEach((note, n) => {
      if (n < done) {
        note.position.copy(stack).y += n * pitch
        note.quaternion.identity()
      } else if (counting && n === done && move > 0) {
        note.position.copy(centre)
        note.quaternion.copy(tilt)
      } else {
        note.position.set(0, (lastNote - n) * pitch, 0).applyQuaternion(lay).add(bottom)
        note.quaternion.copy(lay)
      }
    })

    // The pen lies on the ledger, or goes with the fingers that hold it.
    pen.position.copy(penAt)
    pen.quaternion.copy(penRest)
    play('L', shapeL, dt)
    play('R', shapeR, dt, counting ? 36 : 14)
    if (penOn > 0) {
      tp.copy(penAxis).applyQuaternion(turnOf(self, 'R', tq))
      inModel(self, 'R', pinch.at, tp2).addScaledVector(tp, .025)
      pen.position.lerp(tp2, penOn)
      pen.quaternion.slerp(tq2.setFromUnitVectors(tp3.set(0, 1, 0), tp), penOn)
    }
    lookAt(self, watcher, attention * (now.pose === 'sip' ? .3 : .9))
    if (now.pose === 'sip') self.bones.head.rotateX(.16 * ease((t - now.travel * .9) / .5) * ease((now.travel + now.hold - t) / .4))
    self.update(time, dt, Math.max(attention * .55, i === at('rest') ? .3 : 0))
  }
  return { model: group, person: self, update }
}
