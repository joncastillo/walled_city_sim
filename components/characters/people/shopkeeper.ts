// The Wah Sing keeper on their stool behind the counter: writes up the accounts, counts coins, works the abacus,
// takes tea, reads the paper, fans and stretches, and looks up at whoever comes in. The body comes from
// shopkeeper-motion.json (tools-project/motion/gestures.py); the small work of the hands and the things
// they pick up are laid over it here. The ledger, abacus and paper are part of the shop model.
import * as T from 'three'
import { person } from '.'
import { carried, holdAt, lipsOf, lookAt, mirrored, player, steady, turnIn, turnWrist, wayBlend, type Clip, type Way, type Ways } from './clip'
import { holdOf, palmOf } from './pose'
import { palmFan } from './palm-fan'
import motion from './shopkeeper-motion.json'
import plan from './shopkeeper-plan.json'

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }
const top = .922

// Heights of what the hands rest and work on: the grip of a hand lying there, above the ledger (.94), the
// newspaper (.934), the abacus (.947) and the bare counter.
const onLedger = .956, onCounter = .936
const down: Way = [[.4, -.12, -.9], [.05, -1, .15], onCounter]
const both = (way: Way) => ({ L: way, R: mirrored(way) })
const ways: Ways = {
  // The left holds the ledger flat; the right has the pen.
  write: { L: [[.45, -.12, -.88], [.05, -1, .15], onLedger], R: [[-.5, -.45, -.74], [-.6, -.75, .25]] },
  gaze: both(down),
  // The wad lies in the left palm; the right takes the top note from above.
  count: { L: [[.6, .1, -.8], [.15, 1, .1], .972], R: [[-.8, -.2, -.55], [-.1, -1, .2]] },
  // Fingertips down among the beads.
  abacus: both([[.12, -.55, -.83], [0, -.83, .55], .982]),
  think: { L: down, R: [[-.6, .75, -.2], [-.2, 0, 1]] },
  cup: { L: down },
  sip: { L: down },
  // A finger under the line.
  paper: { L: down, R: [[-.25, -.5, -.83], [-.15, -.85, .5], .962] },
  fanUp: { L: down },
  fan: { L: down },
  stretch: both([[.25, .97, 0], [0, .1, -1]]),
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
  const self = person('clerk', { top: '#6f8b80', bottom: '#4a4650' })
  const group = new T.Group()
  group.add(self.model)
  const cup = teacup(), fan = palmFan(), pen = fountainPen()
  const gold = solid('#b58b45', .35)
  gold.metalness = .6
  const disc = new T.CylinderGeometry(.013, .013, .0036, 16)
  const coins = Array.from({ length: 9 }, () => part(self.model, disc, gold))
  // The takings, counted through once a round.
  const tints = [solid('#b9605a', .85), solid('#8fa58a', .85)]
  const slip = new T.BoxGeometry(.15, .0025, .078)
  const notes = Array.from({ length: 10 }, (_, i) => part(self.model, slip, tints[i % 2]))
  const wad = new T.Vector3(-.1, top + .15, -.37), pile = new T.Vector3(.055, top + .035, -.44)
  const page = newsPage()
  self.model.add(cup, fan, pen, page)
  // Where the fold of the newspaper lies on the counter.
  const fold = new T.Vector3(.16, top + .006, -.6)
  const clip = player(self, motion as Clip, plan)
  const carry = carried(), settleWrists = steady(self), blend = wayBlend(self.model, ways), lips = lipsOf(self)
  const turn = new T.Quaternion(), turnUp = new T.Quaternion(), tipping = new T.Quaternion(), want = new T.Vector3(), palm = new T.Vector3()
  const aims = { L: new T.Vector3(), R: new T.Vector3() }, across = new T.Vector3(1, 0, 0), rim = new T.Vector3()
  // The pen leans back towards his shoulder, its nib on the paper.
  const penLean = new T.Vector3(.2, .8, .56).normalize(), nib = new T.Vector3()
  // Where the pen passes, from the hand's grip: in the fork of thumb and forefinger, clear of the palm.
  const beside = new T.Vector3(-.026, .006, -.014)
  // The cup is held round its side, this far from its middle to the palm.
  const wall = .03
  const beats = motion.beats
  const at = (name: string) => beats.findIndex(x => x.name === name)
  // A little loose change lies in a heap.
  const heap = coins.map((_, i) => new T.Vector3(.012 + .022 * Math.cos(i * 2.4) * Math.sqrt(i / 3), top + .002 + (i % 3) * .002, -.415 + .022 * Math.sin(i * 2.4) * Math.sqrt(i / 3)))
  const cupAt = new T.Vector3(.055, top, -.405), fanAt = new T.Vector3(-.01, top + .006, -.5), penAt = new T.Vector3(-.2, .946, -.47)
  const p = new T.Vector3(), q = new T.Vector3(), right = new T.Vector3()
  coins.forEach((coin, i) => coin.position.copy(heap[i]))
  let attention = 0
  const each = (beats[at('count')].hold - 1.4) / notes.length
  // How far over the page is, at so many seconds into the reading.
  const turning = 1.6
  const turned = (held: number) => ease((held - (beats[at('paper')].hold - turning)) / 1.1)

  const lie = new T.Vector3(), facing = new T.Quaternion()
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
    clear = T.MathUtils.damp(clear, Math.max(0, jar.y + .14 - hand.y) * ease((.15 - off) / .08), 7, dt)
    hand.y += clear
  }

  function update(time: number, dt: number, watcher: T.Vector3) {
    self.model.updateMatrixWorld(true)
    self.model.worldToLocal(p.copy(watcher))
    const near = Math.hypot(p.x, p.z) < 2.8 && p.z < -.3
    attention = T.MathUtils.damp(attention, near ? 1 : 0, 3, dt)
    let grip = .2, leftGrip = .1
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
        grip = .75
      }
      if (now.pose === 'count') {
        // Notes dealt one at a time off the wad in the left hand on to a pile, then gathered up again.
        const reach = ease(t / now.travel), u = (Math.max(0, held) / each) % 1
        const go = held < 0 || held > each * notes.length ? 0 : Math.sin(Math.PI * ease(u))
        left.lerp(wad, reach)
        const back = ease((held - each * notes.length) / .7)
        hand.lerp(q.copy(wad).add(right.set(.055, .02, 0)).lerp(pile, go).lerp(pile, Math.sin(Math.PI * back)), reach)
        hand.y += .035 * Math.sin(Math.PI * go)
        leftGrip = .32
        grip = .45
      }
      if (now.pose === 'abacus') {
        // Flick a few beads, move along a rod, stop to read the sum.
        const busy = work * ease(Math.sin(held * 1.9) * 2 + 1.1)
        hand.x += (.045 * Math.sin(held * 1.15) + .012 * Math.sin(t * 9) * busy) * work
        hand.z += .022 * Math.sin(t * 12) * busy
        hand.y += .014 * Math.abs(Math.sin(t * 6)) * busy
        grip = .45
      }
      if (now.pose === 'paper') {
        // A finger under each line of the news, then the page is taken by its edge and turned over.
        const reading = now.hold - turning, line = (Math.min(Math.max(0, held), reading) / 2.1) % 1
        const n = Math.floor(Math.min(Math.max(0, held), reading) / 2.1)
        const rest = 1 - ease((held - reading + .5) / .5)
        hand.x += (.08 * (ease(line / .85) - ease((line - .85) / .15)) - .02) * work * rest
        hand.z += .02 * Math.min(n, 2) * work * rest
        // Out to the page's edge, over in an arc with it, and back to reading.
        const go = ease((held - reading + .5) / .5) * (1 - ease((held - now.hold + .5) / .5))
        const over = turned(held)
        hand.lerp(q.set(fold.x + .12 * Math.cos(over * Math.PI), top + .045 + .1 * Math.sin(over * Math.PI), fold.z + .01), go)
        grip = .5
      }
      if (now.pose === 'think') left.y += .012 * Math.max(0, Math.sin(t * 9)) * work
      if (now.pose === 'fan') {
        const wave = Math.sin(t * 9) * work
        hand.z += .035 * wave
        hand.y += .012 * wave
      }
      if (now.pose === 'stretch') {
        on(left, bones.head, -.2, .42, -.04, settled)
        on(hand, bones.head, .2, .42, -.04, settled)
        leftGrip = grip = .35
      }
      overJar(hand, dt)
      carry(now.index, time, left, hand)
      aims.L.copy(left)
      aims.R.copy(hand)
    }, (now, poles) => {
      const t = now.t, before = beats[(now.index + beats.length - 1) % beats.length]
      const s = ease(t / Math.max(.3, now.travel))
      const writes = now.pose === 'write' ? before.pose === 'gaze' && now.beat !== 'note' ? 1 : ease((t - now.travel * .35) / (now.travel * .55))
        : before.pose === 'write' ? before.name === 'write' && now.pose === 'gaze' ? 1 : 1 - ease(t / .5) : 0
      for (const side of ['L', 'R'] as const) {
        const { weight, y, rest } = blend(before.pose, now.pose, s, side, turn)
        // Small lifts laid on the clip still show over a hand that keeps a height.
        const lift = Math.max(0, aims[side].y - ((plan.poses as Record<string, { L?: number[], R?: number[] }>)[now.pose]?.[side] ?? plan.base[side])[1] - .004)
        if (rest > .001) {
          want.copy(aims[side]).setY(y + lift)
          holdAt(self, side, self.model.localToWorld(want), turn, rest, poles[side])
        } else turnWrist(self, side, turn, weight)
      }
      // The cup: up from the counter to his lips and back, the hand round it all the way.
      const step = now.beat
      const reach = step === 'cup' ? ease((t - .1) / (now.travel * .9)) : step === 'sip' ? 1 : step === 'cupDown' ? 1 - ease((t - now.travel - .12) / .3) : 0
      if (reach > 0) {
        const lifted = step === 'sip' ? ease(t / now.travel) : step === 'cupDown' ? 1 - ease(t / now.travel) : 0
        const tip = lifted * (.2 + .5 * ease((t - now.travel * .9) / .5) * (step === 'sip' ? ease((now.travel + now.hold - t) / .4) : 0))
        self.model.worldToLocal(self.bones.head.localToWorld(want.copy(lips)))
        want.sub(rim.set(0, .055, .03).applyAxisAngle(across, tip))
        want.lerpVectors(cupAt, want, lifted)
        want.y += .03 * (1 - lifted)
        want.z -= .05 * Math.sin(Math.PI * lifted)
        turnIn(self.model, 'R', [-.35, -.05, -.94], [-.94, 0, .35], turn)
        turnIn(self.model, 'R', [-.75, .25, -.6], [-.6, 0, .8], turnUp)
        turn.slerp(turnUp, lifted)
        self.model.getWorldQuaternion(tipping)
        turn.premultiply(turnUp.setFromAxisAngle(palm.copy(across).applyQuaternion(tipping), tip))
        palm.copy(palmOf('R')).applyQuaternion(turn)
        self.model.localToWorld(want).addScaledVector(palm, -wall - .06 * (1 - reach))
        holdAt(self, 'R', want, turn, ease(reach * 1.3), poles.R)
      }
      // The fan: down to its handle on the counter, then the wrist turns up with it and works.
      const raised = step === 'fan' ? ease(t / now.travel) : step === 'fanDown' ? 1 - ease(t / now.travel) : 0
      const atFan = step === 'fanUp' ? ease(t / (now.travel * .95)) : step === 'fan' ? 1 - raised : step === 'fanDown' ? Math.min(ease(t / now.travel), 1 - ease((t - now.travel - .12) / .3)) : 0
      const fanning = step === 'fanUp' || step === 'fan' || step === 'fanDown'
      if (fanning) {
        turnIn(self.model, 'R', [-.9, -.15, -.4], [0, -1, .1], turn)
        turnIn(self.model, 'R', [-.95, .2, -.25], [-.2, 0, 1], turnUp)
        turn.slerp(turnUp, raised)
        const wave = .3 * Math.sin(t * 9) * raised * (step === 'fan' ? ease((now.travel + now.hold - t) / .4) : 0)
        self.model.getWorldQuaternion(tipping)
        turn.premultiply(turnUp.setFromAxisAngle(palm.copy(across).applyQuaternion(tipping), wave))
        const turning = step === 'fanUp' ? atFan : step === 'fanDown' && t > now.travel ? atFan : 1
        if (atFan > .001) holdAt(self, 'R', self.model.localToWorld(want.set(fanAt.x, onCounter, fanAt.z)), turn, atFan, poles.R)
        if (raised > 0) turnWrist(self, 'R', turn, turning)
      }
      // The pen: nib on the line, the fingers round it just above.
      if (writes > 0) {
        nib.set(aims.R.x - .008, .9415 + Math.max(0, aims.R.y - .979), aims.R.z - .025)
        self.model.localToWorld(want.copy(nib).addScaledVector(penLean, .042).sub(beside))
        turnIn(self.model, 'R', ways.write!.R![0], ways.write!.R![1], turn)
        holdAt(self, 'R', want, turn, writes, poles.R)
      }
      // His chin rests on the backs of his fingers while he thinks.
      const chin = now.pose === 'think' ? ease((t - now.travel * .2) / (now.travel * .8)) : before.pose === 'think' ? 1 - ease(t / .7) : 0
      if (chin > 0) {
        self.model.worldToLocal(self.bones.head.localToWorld(want.copy(lips)))
        want.x += .02
        want.y -= .052 - .003 * Math.sin(t * 5)
        want.z += .012
        turnIn(self.model, 'R', ways.think!.R![0], ways.think!.R![1], turn)
        holdAt(self, 'R', self.model.localToWorld(want), turn, chin, poles.R)
      }
      settleWrists(time)
    })
    const i = now.index, t = now.t
    // The head runs along each line with the finger, and follows the page across.
    if (now.pose === 'paper') {
      const held = t - now.travel, reading = now.hold - turning, line = (Math.max(0, held) / 2.1) % 1
      const work = ease(held / .4) * ease((now.travel + now.hold - t) / .4)
      const yaw = held < reading ? .09 - .18 * (ease(line / .85) - ease((line - .85) / .15)) : -.14 + .34 * turned(held)
      self.bones.head.rotateY(yaw * work)
      self.bones.head.rotateX(-.04 * ease(Math.sin(held * 3) * 3) * work)
    }
    const flip = now.pose === 'paper' ? turned(t - now.travel) : 0
    page.visible = flip > 0 && flip < 1
    page.position.copy(fold).y += .004 * Math.sin(flip * Math.PI)
    page.rotation.set(0, 0, flip * Math.PI)
    // Where the right palm really is, for whatever it is holding.
    self.bones.handR.getWorldPosition(p)
    self.bones.elbowR.getWorldPosition(q)
    right.copy(p).sub(q).setLength(.07).add(p)
    self.model.worldToLocal(right)

    // The cup leaves the counter once the fingers are round it and goes back the same way.
    const cupOn = i === at('sip') || i === at('cup') && t > now.travel + .1 || i === at('cupDown') && t < now.travel + .1
    cup.position.copy(cupAt)
    cup.rotation.set(0, 0, 0)
    if (cupOn) {
      self.bones.handR.localToWorld(p.copy(holdOf('R')))
      palm.copy(palmOf('R')).applyQuaternion(self.bones.handR.getWorldQuaternion(tipping))
      self.model.worldToLocal(p.addScaledVector(palm, wall))
      const lifted = i === at('sip') ? ease(t / now.travel) : i === at('cupDown') ? 1 - ease(t / now.travel) : 0
      cup.rotation.x = lifted * (.2 + (i === at('sip') ? .5 * ease((t - now.travel * .9) / .5) * ease((now.travel + now.hold - t) / .4) : 0))
      cup.position.copy(p).sub(rim.set(0, .03, 0).applyEuler(cup.rotation))
      // Set down, it stands on the counter.
      cup.position.y = Math.max(cup.position.y, top)
    }
    const fanOn = i === at('fan') || i === at('fanUp') && t > now.travel + .15 || i === at('fanDown') && t < now.travel + .15
    if (fanOn) {
      const up = i === at('fan') ? ease(t / now.travel) : i === at('fanDown') ? 1 - ease(t / now.travel) : 0
      fan.rotation.set(-Math.PI / 2 * (1 - up) + .5 * Math.sin(t * 9 - .8) * up * (i === at('fan') ? 1 : 0), -.5 * up, -.2 * up)
      self.bones.handR.localToWorld(p.copy(holdOf('R')))
      self.model.worldToLocal(fan.position.copy(p))
    } else {
      fan.position.copy(fanAt)
      fan.rotation.set(-Math.PI / 2, 0, 0)
    }
    // The pen is in the hand for the accounts and lies on the ledger otherwise.
    const writing = now.pose === 'write' && t > now.travel * .7 || i === at('gaze') || now.pose === 'write' && beats[(i + beats.length - 1) % beats.length].name === 'gaze'
    if (writing) {
      // Held just behind the fingers, its length along the lean, the nib ahead.
      self.bones.handR.localToWorld(p.copy(holdOf('R')))
      self.model.worldToLocal(p)
      pen.quaternion.setFromUnitVectors(rim.set(0, 1, 0), penLean)
      pen.position.copy(p).add(beside).addScaledVector(penLean, .018)
    } else {
      pen.position.copy(penAt)
      pen.rotation.set(Math.PI / 2, 0, 1.1)
    }
    if (writing) grip = .72
    if (cupOn) grip = .45
    if (fanOn) grip = .85
    // Notes: in the left hand, riding under the right fingers, or lying on the pile.
    const counting = i === at('count'), held = t - now.travel
    const done = Math.floor(Math.max(0, held) / each), swept = ease((held - each * notes.length - .35) / .6)
    self.model.worldToLocal(self.bones.handL.localToWorld(lie.copy(holdOf('L'))))
    lie.y += .017
    lie.x += .03
    // Taken up off the counter as the count begins, and put down again as the hands move to the abacus.
    const taken = counting ? ease((t - now.travel * .65) / .4) : i === at('count') + 1 ? 1 - ease(t / .6) : 0
    notes.forEach((note, n) => {
      const u = (Math.max(0, held) / each) % 1
      facing.identity()
      note.position.copy(lie).y += (notes.length - 1 - n) * .0024
      if (n < done) note.position.set(pile.x + .006 * Math.sin(n * 5), top + .002 + n * .0024, pile.z + .005 * Math.cos(n * 3)).lerp(p.copy(lie), swept)
      else if (n === done && held >= 0 && u > .3) {
        // Pinched by its end in the right fingers.
        self.model.worldToLocal(self.bones.handR.localToWorld(note.position.copy(holdOf('R'))))
        note.position.add(p.set(-.062, -.008, -.004))
      }
      note.rotation.set(0, n < done ? .12 * Math.sin(n * 2.3) * (1 - swept) : -.2, 0)
      if (taken < 1) {
        note.position.lerp(p.set(pile.x, top + .002 + n * .0024, pile.z), 1 - taken)
        note.rotation.y *= taken
      }
    })
    // Loose fingers are never quite still.
    const idle = .03 * Math.sin(time * .9) + .02 * Math.sin(time * 2.3)
    const beadsR = now.pose === 'abacus' ? .14 * Math.sin(t * 12) : 0, beadsL = now.pose === 'abacus' ? .1 * Math.sin(t * 7.3 + 2) : 0
    self.close('L', leftGrip + idle + beadsL)
    self.close('R', grip - idle + beadsR)
    lookAt(self, watcher, attention * (now.pose === 'sip' ? .3 : .9))
    self.update(time, dt, Math.max(attention * .55, i === at('rest') ? .3 : 0))
  }
  return { model: group, person: self, update }
}
