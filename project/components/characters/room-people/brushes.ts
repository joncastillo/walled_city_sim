// The brush makers along their bench. Each pair shares one timing: one threads bristles while the other trims,
// they talk, a brush head is passed along and looked over, bristles are tapped level, a back or a brow is eased,
// and it goes back again. The second pair run part of a loop behind the first, and the one at the end further still.
import * as T from 'three'
import { living } from './live'
import { rod } from './seated'
import { brushHead, steel, fibre } from './things'
import { holder } from './hold'
import { fromPose, idle, loose, opened, take } from './fingerwork'
import { holdOf, handTurn, palmOf } from '../people/pose'
import { block, FINGERS, HAND_SHAPES, mixShapes, rod as bar, type FingerName, type HandShape } from '../people/hand'
import type { Side } from '../people/skeleton'
import { lookAt, type Clip } from '../people/clip'
import { drinking, mug } from '../people/mug'
import type { PersonName } from '../people'
import a from './brush-a-motion.json'
import b from './brush-b-motion.json'
import c from './brush-c-motion.json'

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }
const motions = { a, b, c }
// Pale twine and red-handled shears, to stand out from the fibre and the bench.
const twine = new T.MeshStandardMaterial({ color: '#f2ead2', emissive: '#4a463a', roughness: .8 })
const painted = new T.MeshStandardMaterial({ color: '#a8321f', roughness: .5 })

// The makers along the bench, so that two who work as a pair can find each other.
const makers: { g: T.Object3D, head: T.Object3D, role: string, late: number }[] = []

// The middle of a brush from the grip of the hand under it: the back lies on the palm and the far edge stands past
// the knuckles, for the fingers to come up round.
const SEAT = new T.Vector3(0, .012, -.012)
const reachAlong = { L: new T.Vector3(.35, 0, -1), R: new T.Vector3(-.35, 0, -1) }
const palmUp = new T.Vector3(0, 1, 0)
const inPalm = {
  L: handTurn('L', reachAlong.L, palmUp).invert(),
  R: handTurn('R', reachAlong.R, palmUp).invert(),
}
// From the grip of a hand at one end of a brush to its middle.
const END = .08
// Half the back of a brush.
const BACK = new T.Vector3(.085, .0175, .0325)
// How far the rings of the shears lie behind their pivot, and apart.
const RING_BACK = .0432, RING_APART = .0324

// From the grip of a passing hand to the middle of the brush, towards the other maker.
const passOffset = (side: -1 | 1) => side * .045

// The bench top, and where each thing lies on it in the maker's own space (they face +Z, their left is +x).
const BENCH = .757

// phase shifts the small strokes, so no two work in step.
// late keeps a pair out of step with the next; phase the small strokes of one person.
function maker(who: PersonName, top: string, role: keyof typeof motions, phase: number, late = 0) {
  return () => {
    const { g, self, motion, face, run } = living(who, { top }, motions[role] as Clip)
    const { bones } = self
    const me = { g, head: bones.head, role, late }
    makers.push(me)
    const other = new T.Vector3(), seen = new T.Vector3()
    const passed = brushHead(), own = brushHead()
    const shears = new T.Group()
    for (const side of [-1, 1]) {
      const blade = new T.Mesh(new T.BoxGeometry(.008, .004, .11), steel)
      blade.position.set(0, side * .002, .04)
      const arm = new T.Group()
      const ring = new T.Mesh(new T.TorusGeometry(.018, .0055, 6, 14).rotateX(Math.PI / 2), painted)
      ring.position.set(side * .012, 0, -.032)
      arm.add(blade, ring)
      shears.add(arm)
    }
    shears.scale.setScalar(1.35)
    const bundle = new T.Group()
    for (let i = 0; i < 12; i++) {
      const stem = new T.Mesh(new T.CylinderGeometry(.004, .004, .13, 5), fibre)
      stem.position.set(Math.cos(i * 2.4) * .004 * Math.sqrt(i), .03, Math.sin(i * 2.4) * .004 * Math.sqrt(i))
      bundle.add(stem)
    }
    // The thread and tuft being drawn through, and what the shears cut off.
    const thread = rod(.0028, twine), tuft = new T.Group()
    for (let i = -2; i <= 2; i++) {
      const stem = new T.Mesh(new T.CylinderGeometry(.0022, .0022, .09, 4), fibre)
      stem.rotation.z = i * .12
      stem.position.set(i * .006, .03, 0)
      tuft.add(stem)
    }
    const clippings = Array.from({ length: 14 }, (_, i) => {
      const bit = new T.Mesh(new T.BoxGeometry(.003, .003, .022), fibre)
      bit.rotation.set(i * 1.9, i * 2.7, i)
      return bit
    })
    // The threader's brush, filling with each tuft drawn through, and the finished ones stacked beside it.
    // The brush they thread is the one they pass along.
    const filling = passed, finished = [brushHead(), brushHead()]
    finished.forEach((brush, i) => brush.position.set(-.25, .775 + i * .05, .36))
    // Their tea, drunk when they ease their back.
    const cup = mug(), saucer = new T.Vector3(-.33, .803, .22)
    if (role === 'a') g.add(cup, ...finished)
    // The tufts on a brush head, a row at a time from one end.
    const tufts = (brush: T.Group) => brush.children.slice(1).sort((x, y) => x.position.x - y.position.x)
    const planted = tufts(filling), standing = tufts(own)
    g.add(passed, own, shears, bundle, thread.mesh, tuft, ...clippings)
    const L = new T.Vector3(), R = new T.Vector3(), q = new T.Vector3()
    const beats = motions[role].beats
    const start = (name: string) => beats.find(x => x.name === name)!.start

    const hold = holder(self), length = motion.duration
    const clipL = new T.Vector3(), clipR = new T.Vector3(), to = new T.Vector3(), point = new T.Vector3()
    const C = new T.Vector3(), rest = new T.Vector3(), along = new T.Vector3(), way = new T.Vector3()
    const frame = new T.Matrix4(), upAxis = new T.Vector3(), side = new T.Vector3()
    // Body space (facing -Z) from the maker's own (facing +Z) and back.
    const flip = (v: T.Vector3) => v.set(-v.x, v.y, -v.z)
    // Palm up under the back of a brush, the fingers curling up its far edge.
    const cradle = (hand: 'L' | 'R', centre: T.Vector3, weight: number) => {
      point.copy(centre).sub(SEAT)
      hold.place(hand, point, reachAlong[hand], palmUp, weight, .45)
    }
    // Carry the wood with the actual wrist. Blend back to the shared orientation
    // when passing it, setting it down or taking it by both ends.
    const relative = new T.Quaternion(), bodyTurn = new T.Quaternion(), offset = new T.Vector3()
    function carry(brush: T.Group, hand: Side, seat: T.Vector3, weight: number) {
      hold.grasp(hand, self.model, brush.position)
      self.model.getWorldQuaternion(bodyTurn).invert()
      bones[`hand${hand}`].getWorldQuaternion(relative).premultiply(bodyTurn).multiply(inPalm[hand])
      // The maker faces +Z, half a turn from the body frame.
      relative.set(-relative.x, relative.y, -relative.z, relative.w)
      brush.quaternion.slerp(relative, weight)
      flip(brush.position).add(flip(offset.copy(seat)).applyQuaternion(brush.quaternion))
    }
    // A hand at each end of a brush, to turn it over and look along it.
    const end = (hand: 'L' | 'R', centre: T.Vector3, weight: number) => {
      const out = hand === 'L' ? -1 : 1
      point.copy(centre).add(way.set(out * END, 0, 0))
      hold.place(hand, point, to.set(-out * .15, -.05, -1), upAxis.set(-out, 0, 0), weight, .6)
    }

    // The fingers round each thing are fitted once, with the arms in the pose that holds it.
    motion.apply(4)
    // Each fingertip goes to its own point on the thing, so it truly touches, whatever angle the wrist reached.
    const onto = (side: Side, shape: HandShape, spot: (which: FingerName | 'thumb', tip: T.Vector3) => T.Vector3) => {
      for (const which of [...FINGERS, 'thumb'] as const) shape = self.fingerTo(side, which, spot(which, self.jointsIn(side, which, shape)[3].clone()), shape)
      return shape
    }
    // Under the brush, stop each link against the wood, including the bottom
    // corners that the middle joints must clear before the tips curl upward.
    const underBrush = (side: Side, x: number) => {
      const centre = SEAT.clone().setX(x).applyQuaternion(inPalm[side]).add(holdOf(side))
      return self.wrap(side, block(centre, BACK, inPalm[side]), {
        from: { ...HAND_SHAPES.flat, spread: .05, thumb: [.1, .3, 0, 0] }, free: 'flatCarry',
      })
    }
    // At an end, fingers round the far face and thumb round the near one.
    const brushEnd = (side: Side, out: number) => {
      end(side, new T.Vector3(0, .93, -.3), 1)
      const local = fromPose(self, side)
      const centre = hold.grasp(side, self.model, new T.Vector3())
      centre.x -= out * END
      return onto(side, HAND_SHAPES.wrapThick, (which, tip) => {
        const from = self.model.worldToLocal(bones[`hand${side}`].localToWorld(tip)).sub(centre)
        const thumb = which === 'thumb'
        from.z = (thumb ? 1 : -1) * (BACK.z + .007)
        from.x = out * (BACK.x - (thumb ? .022 : .016))
        from.y = thumb ? .008 : T.MathUtils.clamp(from.y, -.03, .012)
        return local.point(from.add(centre))
      })
    }
    // Round a post or a mug from where the palm meets it: the fingers past its far side, the thumb back round the
    // near one. middle, stem and the result are in the hand joint's space.
    const round = (side: Side, middle: T.Vector3, stem: T.Vector3, radius: number, low: number, high: number) => {
      const palmward = palmOf(side).negate().projectOnPlane(stem).normalize()
      const onward = new T.Vector3(0, -1, 0).projectOnPlane(stem).projectOnPlane(palmward).normalize()
      return (which: FingerName | 'thumb', tip: T.Vector3) => {
        const turn = which === 'thumb' ? -1.25 : 1.75, along = T.MathUtils.clamp(tip.sub(middle).dot(stem), low, high)
        return middle.clone().addScaledVector(palmward, radius * Math.cos(turn)).addScaledVector(onward, radius * Math.sin(turn)).addScaledVector(stem, along)
      }
    }
    const cradled = {} as Record<Side, HandShape>, ended = {} as Record<Side, HandShape>, bundled = {} as Record<Side, HandShape>
    for (const [hand, out] of [['L', -1], ['R', 1]] as const) {
      cradled[hand] = underBrush(hand, role === 'a' || hand === 'R' ? passOffset(out) : 0)
      ended[hand] = brushEnd(hand, out)
      // One fist above the other on the bundle of fibre.
      hold.round(hand, point.set(out * .008, .84, -.34), upAxis.set(0, 1, 0), to.set(-out * .35, -.2, -1), 1, .6)
      const local = fromPose(self, hand), middle = holdOf(hand).addScaledVector(palmOf(hand), .008), axis = local.way(upAxis)
      const wrapped = self.wrap(hand, bar(middle.clone().addScaledVector(axis, -.06), middle.clone().addScaledVector(axis, .07), .017))
      bundled[hand] = self.fingerTo(hand, 'thumb', round(hand, middle, axis, .025, -.05, .03)('thumb', self.jointsIn(hand, 'thumb', wrapped)[3].clone()), wrapped)
    }
    // Their mug, taken round its body from the side.
    hold.round('R', point.set(.134, .95, -.25), along.set(0, 1, 0), to.set(-.2, 0, -1), 1, .7)
    const local = fromPose(self, 'R'), grip = self.model.worldToLocal(bones.handR.localToWorld(holdOf('R')))
    const body = local.point(grip.add(way.set(-.034, .005, 0))), stem = local.way(way.set(0, 1, 0))
    const mugged = onto('R', HAND_SHAPES.wrapThick, round('R', body, stem, .049, -.038, .024))
    // A tuft pinched between the thumb and the first finger.
    const nip = HAND_SHAPES.pinch, meet = new T.Vector3(...self.jointsIn('R', 'index', nip)[3].toArray())
    const toThumb = self.jointsIn('R', 'thumb', nip)[3].clone().sub(meet).setLength(.013)
    const pinched = self.fingerTo('R', 'thumb', meet.add(toThumb), nip)
    // The shears hang on the middle finger and the thumb: find a shape that brings both to the rings, then hang the
    // shears from where the fingers are. The blades point out past the palm side of the hand.
    const ringed: HandShape = { ...HAND_SHAPES.rest, index: [.3, .5, .3], middle: [.55, .85, .45], ring: [1, 1.25, .7], little: [1.15, 1.3, .7], thumb: [.6, .2, .15, .2] }
    const midOf = (which: 'middle' | 'thumb', shape: HandShape) => {
      const joints = self.jointsIn('R', which, shape)
      return joints[1].clone().lerp(joints[2], .5)
    }
    const under = midOf('middle', ringed)
    const [shut, wide] = [RING_APART, RING_APART + .009].map(apart => self.fingerTo('R', 'thumb', under.clone().addScaledVector(self.curl.R, apart), ringed, 'middle'))
    const over = midOf('thumb', shut)
    const across = over.clone().sub(under).normalize(), rings = over.clone().add(under).multiplyScalar(.5)
    const ahead = palmOf('R').multiplyScalar(.8).add(way.set(0, -.6, 0)).projectOnPlane(across).normalize()
    const pivot = rings.clone().addScaledVector(ahead, RING_BACK)
    const hung = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(across, ahead.clone().cross(across), ahead))
    // Turn the hand so the shears point along blade with the thumb's ring towards thumbward, their pivot at at.
    const blade = new T.Vector3(), thumbward = new T.Vector3(), knuckles = new T.Vector3(), facing = new T.Vector3(), grasped = new T.Vector3()
    function shear(at: T.Vector3, weight: number) {
      side.crossVectors(thumbward, blade).normalize()
      knuckles.copy(blade).multiplyScalar(.6).addScaledVector(side, -.8)
      facing.copy(blade).multiplyScalar(.8).addScaledVector(side, .6)
      grasped.copy(rings).sub(holdOf('R')).applyQuaternion(handTurn('R', knuckles, facing))
      hold.place('R', grasped.negate().add(at).addScaledVector(blade, -RING_BACK), knuckles, facing, weight, .55)
    }
    // Where the shears lie when put down, in the space of g, and the way they point then.
    const lies = new T.Vector3(-.11, BENCH + .006, .325), lying = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), .9)
    const hand = new T.Quaternion(), stood = new T.Quaternion()

    run((clock, dt) => {
      const time = clock + late
      const at = ((time % length) + length) % length
      // Seconds since a moment of the loop, the shorter way round.
      const since = (t: number) => ((at - t + length * 1.5) % length) - length / 2
      // One around the moment a hand takes a thing up or sets it down.
      const moment = (t: number) => ease((since(t) + .75) / .6) * ease((.75 - since(t)) / .6)
      // Whether at is between two moments, and the same eased in before and out after.
      const within = (from: number, till: number) => (at - from + length) % length <= (till - from + length) % length
      const around = (from: number, till: number, edge = .6) => within(from, till) ? 1
        : Math.max(ease(1 - ((from - at + length) % length) / edge), ease(1 - ((at - till + length) % length) / edge))
      // And eased in after and out before, inside the two moments.
      const inside = (from: number, till: number, edge = .6) => within(from, till)
        ? ease(((at - from + length) % length) / edge) * ease(((till - at + length) % length) / edge) : 0

      // The passed head: with A until B's fingers meet theirs, with B until it goes back.
      const gets = start('give') + 1.3, returns = start('giveBack') + 1.3
      // Trimmers put their own brush and shears down to take the other's, and pick them up again after.
      const putDown = start('give') + .2, takeUp = start('takeBack') + 1.1
      // The one looking it over lays it down to rest their arms, and lifts it to hand it back.
      const lay = start('tap') + 1, lift = start('giveBack') - .1
      // The threader squares a bundle of fibre between both hands.
      const gather = start('inspect') + 1, spread = start('ease') - .3

      let snip = 0, drawing = 0, hit = 0
      let held: { drop: number } | null = null
      const now = motion.apply(time, (now, left, right) => {
        const t = now.t, held = t - now.travel, work = ease(held / .5) * ease((now.hold - held) / .4)
        const beatTime = time + phase
        const busy = now.beat === 'thread' || now.beat === 'work' || (now.beat === 'tap' || now.beat === 'ease') && role === 'c'
        if (busy && role === 'a') {
          // Draw a tuft through: down to the hole, pull up and out.
          const u = (beatTime * .8) % 1, pull = u < .65 ? ease(u / .65) : 1 - ease((u - .65) / .35)
          drawing = work
          right.y += .17 * pull * work
          right.x += .14 * pull * work
          left.x += .008 * Math.sin(beatTime * 5) * work
        } else if (busy) {
          // Snip along the tips, then turn the head.
          snip = work * ease(Math.sin(beatTime * 1.7) * 2 + 1)
          // The brush held low enough to leave their face in view.
          left.y -= .04 * work
        }
        if (now.beat === 'tap' && role === 'a') hit = Math.abs(Math.sin(beatTime * 6)) * work * ease(Math.sin(beatTime * 1.9) * 2 + 1)
        if (now.beat === 'chat') {
          right.y += .05 * Math.max(0, Math.sin(beatTime * 3)) * work
          right.x += .03 * Math.sin(beatTime * 2) * work
        }
        if (now.beat === 'ease' && role === 'a') {
          bones.head.rotateX(.22 * drinking(t).tip)
          self.model.updateMatrixWorld(true)
        } else if (now.beat === 'ease') {
          right.x += .03 * Math.sin(beatTime * 4) * work
          right.y += .012 * Math.cos(beatTime * 4) * work
        }
        // Hands meet half way between the two who pass the head, each at their own end of it.
        const passing = now.beat === 'give' || now.beat === 'giveBack' ? ease(t / now.travel)
          : now.beat === 'take' || now.beat === 'takeBack' ? 1 - ease(t / .7) : 0
        const pair = makers.find(x => x !== me && x.role !== role && x.role !== 'c' && x.late === late && x.g.parent === g.parent)
        if (passing && role !== 'c') {
          const half = (pair ? Math.abs(pair.g.position.x - g.position.x) : .65) / 2
          const hand = role === 'a' ? left : right
          hand.lerp(to.set((role === 'a' ? -1 : 1) * (half - .045), .865, -.27), passing)
        }
        clipL.copy(left)
        clipR.copy(right)
      })
      const beat = now.beat, t = now.t
      // Talk, then a laugh that rocks them back.
      const talking = beat === 'chat' && (role === 'a' ? t < 3.2 : t > 2.4)
      const laugh = beat === 'chat' ? ease((t - 3.6) / .4) * ease((5.1 - t) / .5) : 0
      bones.torso.rotateX(.05 * laugh * (1 + Math.sin(time * 13 + phase)) + .012 * Math.sin(time * 1.6 + phase))
      // Round to each other to talk.
      const mate = makers.find(x => x !== me && x.role !== role && x.late === late && x.g.parent === g.parent)
      const turned = beat === 'chat' && mate ? ease((t - .3) / .8) * ease((now.travel + now.hold - t) / .7) : 0
      if (turned) {
        mate!.head.getWorldPosition(other)
        bones.torso.rotateY(-.2 * Math.sign(self.model.worldToLocal(seen.copy(other)).x) * turned)
      }
      if (beat === 'chat' && !talking) bones.head.rotateX(-.09 * Math.max(0, Math.sin(t * 4.3)))
      self.update(time, dt, Math.max(laugh, beat === 'give' || beat === 'giveBack' ? .5 : .12))
      if (turned) {
        self.model.updateMatrixWorld(true)
        lookAt(self, other, turned)
      }
      if (talking) face({ aa: .3 * Math.max(0, Math.sin(time * 10)) * ease(Math.sin(time * 2.3) + .9), pp: .2 * Math.max(0, Math.sin(time * 7)) })
      if (laugh > .1) face({ aa: .4 * laugh })
      self.model.updateMatrixWorld(true)

      // Each hand lies easy until it takes something up: then it opens to it and closes round it.
      let shapeL = idle(time, phase), shapeR = idle(time, phase + 2.6), busyL = 0, busyR = 0
      const inL = (shape: HandShape, weight: number) => {
        if (weight > 0) shapeL = take(shapeL, opened(shape), shape, weight)
        busyL = Math.max(busyL, weight)
      }
      const inR = (shape: HandShape, weight: number) => {
        if (weight > 0) shapeR = take(shapeR, opened(shape), shape, weight)
        busyR = Math.max(busyR, weight)
      }

      if (role === 'a') {
        // Left hand: the brush, from getting it back until it is handed on.
        const has = within(returns, gets)
        const w = around(returns, gets)
        if (w > 0) cradle('L', C.copy(clipL).add(SEAT), w)
        inL(cradled.L, w)
        filling.visible = has
        if (has) {
          filling.quaternion.identity()
          carry(filling, 'L', way.copy(SEAT).setX(passOffset(-1)), 1 - Math.max(moment(gets), moment(returns)))
        }
        // It comes back with a few tufts to redo, which are drawn in before it goes over again.
        const pulls = (from: string) => Math.floor(Math.max(0, within(start(from), gets) ? (at - start(from) + length) % length - 1.2 : 0) * .8)
        const count = Math.min(14, 9 + pulls('work'))
        planted.forEach((stem, i) => stem.visible = i < count)

        // Both hands: the bundle, lifted from the bench, stood on end and tapped level.
        const taking = Math.max(moment(gather), moment(spread), inside(gather, spread, .1))
        const upright = inside(gather, spread, .7)
        rest.set(.1, BENCH + .012, .36)
        flip(C.lerpVectors(clipL, clipR, .5))
        C.y = BENCH + .045 + .05 * hit
        C.z = .34
        bundle.visible = true
        bundle.position.lerpVectors(rest, C, upright)
        bundle.rotation.set(0, 0, Math.PI / 2 * (1 - upright))
        if (taking > 0) {
          flip(C.copy(bundle.position))
          // Lying, they are picked up from above with the thumbs inward; standing, one fist is above the other.
          for (const [hand, out] of [['L', -1], ['R', 1]] as const) {
            point.copy(C).add(way.set(out * (.008 + .037 * (1 - upright)), .007 * (1 - upright) + (out > 0 ? .062 * upright : 0), 0))
            upAxis.set(-out * (1 - upright), upright, 0)
            hold.round(hand, point, upAxis, to.set(-out * .35 * upright, -.5 + .3 * upright, -1), taking, .6)
          }
          inL(bundled.L, taking)
          inR(bundled.R, taking)
        }
        // Right hand: pinching the tuft through.
        inR(pinched, Math.min(1, drawing * 2))

        // And the tea, taken by the body of the mug, raised, tipped to the lips and set down.
        const sip = beat === 'ease' ? drinking(t) : null
        cup.position.copy(saucer)
        cup.rotation.set(0, Math.PI / 2, 0)
        if (sip && sip.reach > 0) {
          self.model.updateMatrixWorld(true)
          flip(C.copy(saucer))
          self.model.worldToLocal(bones.head.localToWorld(point.set(0, -.022, -.148)))
          C.lerp(point, sip.lift)
          const tip = sip.tip * .9
          // Fingers round the far side, thumb up; the palm lies against the right of the mug.
          point.copy(C).add(way.set(.034, -.005, 0))
          hold.round('R', point, along.set(0, Math.cos(tip), Math.sin(tip)), to.set(-.2, 0, -1), sip.reach, .7)
          inR(mugged, sip.reach)
          if (sip.held) {
            flip(hold.grasp('R', self.model, C).add(way.set(-.034, .005, 0)))
            cup.position.copy(C)
            cup.rotation.x = -tip
          }
        }
      } else {
        own.visible = true
        // Their own brush, in the left hand or lying on the bench.
        const holds = role === 'c' || within(takeUp, putDown)
        const down = role === 'c' ? 0 : Math.max(moment(putDown), moment(takeUp))
        rest.set(.12, BENCH + .018, .36)
        // Two hands on whichever brush is being looked over.
        const looking = role === 'c' ? inside(start('inspect') + .7, start('tap') + .3) : inside(start('inspect') + .5, lay - .4)
        const wl = role === 'c' ? 1 : around(takeUp, putDown, .4)
        flip(C.copy(rest))
        way.copy(clipL).add(to.set(0, .012, .015))
        way.lerp(C, down)
        C.copy(way)
        if (role === 'c') {
          C.lerp(to.lerpVectors(clipL, clipR, .5), looking)
          cradle('L', C, 1 - looking)
          end('L', C, looking)
          inL(mixShapes(cradled.L, ended.L, looking), 1)
        } else {
          const w = Math.max(wl, down)
          cradle('L', C, w * (1 - down))
          end('L', C, down)
          inL(mixShapes(cradled.L, ended.L, down), w)
        }
        const tilt = role === 'c' ? looking * (-.7 + .5 * Math.sin(t * 1.4)) : 0
        own.rotation.set(tilt, 0, 0)
        if (holds) {
          const ends = role === 'c' ? looking : down
          carry(own, 'L', to.copy(SEAT).lerp(point.set(END, 0, 0), ends), 1 - ends)
        } else own.position.copy(rest)

        // Right hand: the shears, thumb and finger through the rings.
        const cuts = role === 'c' ? !within(start('inspect') + .3, start('tap') + 1) : within(takeUp, putDown)
        const wr = role === 'c' ? 1 - inside(start('inspect') - .3, start('tap') + 1.6) : around(takeUp, putDown, .4)
        const drop = role === 'c' ? Math.max(moment(start('inspect') + .3), moment(start('tap') + 1))
          : Math.max(moment(putDown), moment(takeUp))
        // The blades work along the tips of the other hand's brush.
        C.set(-.045 * Math.sin((time + phase) * 1.3) * snip, .085, 0)
        flip(C.applyQuaternion(own.quaternion).add(own.position))
        flip(blade.set(1, -.1, .25).normalize().applyQuaternion(own.quaternion))
        point.copy(C).addScaledVector(blade, -.107)
        if (!holds) point.copy(clipR)
        // Put down, they turn flat on the bench and the hand rolls over with them.
        const w = Math.max(wr, drop)
        blade.lerp(to.set(-.78, 0, -.62), drop).normalize()
        thumbward.set(0, 1 - drop, 0).addScaledVector(to.set(-.62, 0, .78), drop).normalize()
        point.lerp(flip(to.copy(lies)), drop)
        if (w > 0) shear(point, w)
        const inRings = Math.max(cuts ? wr : 0, drop)
        const gape = Math.abs(Math.sin((time + phase) * 9)) * snip
        inR(mixShapes(shut, wide, gape), inRings)
        shears.visible = true
        shears.position.copy(lies)
        shears.quaternion.copy(lying)
        if (cuts) held = { drop }
        shears.children.forEach((arm, i) => { arm.rotation.y = (i ? -1 : 1) * (.02 + .2 * gape) })

        // The one passed along.
        if (role === 'b') {
          const mine = within(gets, returns), laid = within(lay, lift)
          const set = Math.max(moment(lay), moment(lift))
          const reach = around(gets, returns, .5) * (laid ? set : 1)
          const two = inside(start('inspect') + .5, lay - .4, .7)
          rest.set(-.28, BENCH + .018, .34)
          C.copy(clipR).add(to.set(passOffset(1), .012, .015))
          C.lerp(to.set(0, (clipL.y + clipR.y) / 2 + .012, (clipL.z + clipR.z) / 2 + .015), two)
          C.lerp(flip(to.copy(rest)), set)
          if (reach > 0) {
            const ends = Math.max(two, set)
            cradle('R', way.copy(C).add(to.set(-passOffset(1), 0, 0)), reach * (1 - ends))
            end('R', C, reach * ends)
            inR(mixShapes(cradled.R, ended.R, ends), reach)
          }
          if (two > 0) {
            end('L', C, two)
            inL(ended.L, two)
          }
          passed.visible = mine
          passed.rotation.set(two * (-.6 + .55 * Math.sin((t + at) * 1.4)), 0, 0)
          if (mine && !laid) {
            const ends = Math.max(two, set)
            const seat = to.copy(SEAT).setX(passOffset(1)).lerp(point.set(-END, 0, 0), ends)
            carry(passed, 'R', seat, 1 - Math.max(ends, moment(gets), moment(returns)))
          } else passed.position.copy(rest)
        }
      }
      self.shape('L', shapeL)
      self.shape('R', shapeR)
      loose(self, 'L', time, phase, 1 - busyL)
      loose(self, 'R', time, phase + 2.6, 1 - busyR)
      g.updateMatrixWorld(true)
      // The shears ride the fingers, and settle where they lie as the hand brings them there.
      if (held) {
        bones.handR.getWorldQuaternion(hand)
        g.worldToLocal(bones.handR.localToWorld(shears.position.copy(pivot))).lerp(lies, held.drop)
        shears.quaternion.copy(g.getWorldQuaternion(stood).invert().multiply(hand).multiply(hung)).slerp(lying, held.drop)
      }

      thread.mesh.visible = tuft.visible = drawing > .5 && filling.visible
      // The tuft sits between the finger ends and the thumb.
      if (role === 'a') {
        // The stems are nipped a little above their foot.
        g.worldToLocal(self.tip('R', 'index', R))
        R.lerp(g.worldToLocal(self.tip('R', 'thumb', q)), .5)
        tuft.position.copy(R)
        q.set(-.07 + .006 * planted.filter(x => x.visible).length, .03, 0)
        thread.between(q.applyQuaternion(filling.quaternion).add(filling.position), R)
      } else thread.mesh.visible = tuft.visible = false
      // Ragged until the shears have been along it: each tuft comes down to length in turn.
      const trimmed = (((at - start(role === 'c' ? 'tap' : 'work')) % length + length) % length) / 16
      standing.forEach((stem, i) => {
        const long = 1 + .7 * (1 - ease(trimmed * standing.length - i))
        stem.scale.y = long
        stem.position.y = .0125 + .0375 * long
      })
      clippings.forEach((bit, i) => {
        bit.visible = role !== 'a' && snip > 0
        // Each falls from the tips to the bench while the shears go.
        const fall = (time * 1.7 + i * .37) % 1
        bit.position.set(own.position.x - .06 + .009 * i + .02 * Math.sin(i * 5), Math.max(BENCH, own.position.y + .08 - .3 * fall * fall), own.position.z + .03 * Math.sin(i * 3) + .02 * fall)
      })
    })
    return g
  }
}

export const brushmakers: Record<string, () => T.Object3D> = {
  brushmaker1: maker('clerk', '#b8774c', 'a', 0),
  brushmaker2: maker('elder', '#c49a6a', 'b', 1.3),
  brushmaker3: maker('porter', '#a86a48', 'a', 2.9, 17),
  brushmaker4: maker('clerk', '#c8a070', 'b', 4.1, 17),
  brushmaker5: maker('porter', '#b08058', 'c', 5.6, 31),
}
