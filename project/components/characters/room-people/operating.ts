import * as T from 'three'
import { figure } from '.'
import { living, onDraw } from './live'
import { lookAt, type Clip } from '../people/clip'
import { holdOf, palmOf, palmRound } from '../people/pose'
import { HAND_SHAPES, block, mixShapes, type HandShape } from '../people/hand'
import { POSES, closeOn, fingering, fistRound, shaped } from './finger-shapes'
import { breathe, during, hands, soft, type Way } from './hands'
import { b1Part } from '../../architecture/b1-parts'
import surgeonMotion from './surgeon-motion.json'
import nurseMotion from './nurse-motion.json'

// The wait before the operation. The doctor looks over and wipes the forceps and glances at the clock; the nurse
// holds the patient's hand, wrings out a cloth from a basin to wipe their brow, takes their pulse and strokes their hair; the patient breathes
// unevenly, turns their head to the nurse and away and grips back. The two clips share one timing.
const gauzeRadius = .019

// The folds gather under the fingers and flare a little at the uneven ends.
function foldedGauze() {
  const cloth = new T.CylinderGeometry(gauzeRadius, gauzeRadius, .06, 32, 12, true)
  const folds = cloth.attributes.position
  for (let i = 0; i < folds.count; i++) {
    const x = folds.getX(i), y = folds.getY(i), z = folds.getZ(i)
    const a = Math.atan2(z, x), edge = (y / .03) ** 4
    const crease = .5 + .5 * Math.sin(5 * a + y * 42 + .6 * Math.sin(3 * a))
    const r = 1 - .075 * crease ** 3 + edge * (.055 + .035 * Math.cos(3 * a))
    folds.setXYZ(i, x * r, y + .003 * Math.sin(2 * a) + .001 * Math.sin(7 * a), z * r)
  }
  cloth.computeVertexNormals()
  return new T.Mesh(cloth, new T.MeshStandardMaterial({ color: '#e4e1d6', roughness: .95, side: T.DoubleSide }))
}

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }

// The patient on the table, so the nurse's hands can find them.
const patients: { g: T.Object3D, bones: ReturnType<typeof figure>['bones'] }[] = []

// A doctor trained over the border, with no licence here. He holds ovum (placenta) forceps up, away from the patient.
function doctor() {
  const { g, self, motion, face, run } = living('surgeon', { top: '#ffffff', bottom: '#4a4c52' }, surgeonMotion as Clip)
  const h = hands(g, self), { bones } = self
  const tool = b1Part(g, 'ovum-forceps') ? g.children[g.children.length - 1] : null
  tool?.scale.setScalar(1.2)
  const rag = foldedGauze()
  g.add(rag)
  const v = () => new T.Vector3()
  const rings = v(), axis = v(), spread = v(), flatWay = v(), wipeAt = v(), pocket = v(), held = v(), gaze = v(), gazeTo = v(), q = v(), out = v()
  const basis = new T.Matrix4()
  // In the right hand the ring finger goes through one finger ring and the thumb through the other, the first
  // finger lies along the shank and the shanks run on past the hand.
  const fingers = fingering(self), fitted = ringFit(self)
  // The gauze is squeezed round the blades in the left fist, which lies across them.
  const palm = palmOf('L'), acrossPalm = v().crossVectors(palm, v().set(0, -1, 0))
  const ragAt = self.jointsIn('L', 'middle', POSES.loose)[0].clone().addScaledVector(palm, .03)
  ragAt.y -= .006
  const fist = fistRound(self, 'L', ragAt, gauzeRadius, acrossPalm)
  const thumbway = v(), ahead = v(), inward = v()
  // A left hand turned so that the gauze in it lies round a bar running along `axis`.
  function around(point: T.Vector3, axis: T.Vector3, towards: T.Vector3, weight: number) {
    thumbway.copy(axis).negate()
    ahead.copy(towards).addScaledVector(thumbway, -towards.dot(thumbway)).normalize()
    inward.copy(palmRound('L', ahead, thumbway))
    h.place('L', point, way(ahead), way(inward), weight, ragAt)
  }
  const ahead0 = new T.Vector3(-.75, -.05, .66)
  let gazing = 0
  const way = (a: T.Vector3): Way => [a.x, a.y, a.z]
  run((time, dt) => {
    const now = motion.apply(time, (now, left, right) => {
      const t = now.t, after = t - now.travel, work = ease(after / .5) * ease((now.hold - after) / .4)
      // Looked over at chest height, where they do not stand in front of the doctor's own face.
      const turning = soft(t / (now.travel + .3))
      right.y -= .07 * (now.beat === 'comfort' ? 1 : now.beat === 'ready' ? turning : now.beat === 'brow' ? 1 - turning : 0)
      // Waiting through the talk, the forceps stay up in front of the waist, not trailing by the hip.
      const waiting = (beat: string) => beat === 'talk' || beat === 'look' || beat === 'stroke' || beat === 'hush'
      const wiping = (beat: string) => beat === 'brow' || beat === 'pulse'
      const lift = now.beat === 'talk' || now.beat === 'look' ? turning : waiting(now.beat) ? 1 : now.beat === 'pulse' || now.beat === 'ready' ? 1 - turning : 0
      right.y += .2 * lift
      // Draw back towards the coat as the arm settles over the drape.
      right.z += .015 * lift
      // High enough to be clear of the draped knee while being wiped.
      right.y += .08 * (wiping(now.beat) ? turning : now.beat === 'talk' || now.beat === 'look' ? 1 - turning : 0)
      if (now.beat === 'comfort' || now.beat === 'ready') {
        right.y += .014 * Math.sin(after * 1.7) * work
        right.x += .018 * Math.sin(after * 1.1) * work
      }
      // Ease into a lower limit even between beats, when the clip dips before the lift catches up.
      const low = 1.21 - right.y
      right.y += .5 * (low + Math.hypot(low, .024))
      breathe(self, time + 1.7, .9, 1.35)
    })
    const { beat, t, travel, hold } = now, stop = travel + hold, after = t - travel
    const is = (name: string) => beat === name
    const wiping = is('brow') || is('pulse')

    // The way the forceps point: tipped up to be looked over, laid across to be wiped, forward while waiting.
    // Each step eases from the last one's.
    const aims: Record<string, Way> = {
      comfort: [.1, .88, .48], ready: [.08, .86, .5], brow: [.62, .42, .66], pulse: [.64, .36, .68],
      talk: [.1, .78, .62], look: [.12, .82, .56], stroke: [.06, .76, .65], hush: [.45, .7, .55],
    }
    const order = surgeonMotion.beats
    const before = order[(now.index + order.length - 1) % order.length].name
    const turning = soft(t / (travel + .3))
    axis.fromArray(aims[before]).normalize().lerp(q.fromArray(aims[beat]).normalize(), turning)
    // Turned a little one way and the other to catch the light.
    const rollAmount = (name: string) => name === 'comfort' || name === 'ready' ? .5 : .15
    const roll = Math.sin(time * .9) * T.MathUtils.lerp(rollAmount(before), rollAmount(beat), turning)
    axis.x += .07 * Math.sin(time * .9)
    axis.normalize()
    h.place('R', null, way(axis), [.9, .1 + .5 * roll, -.25], 1)

    // The gauze: out of the coat pocket, along the blades and back, and put away again.
    at(bones.hips, -.15, .03, -.125, pocket)
    // Finish the return before releasing the cloth. Keep the hand at the pocket through both grip changes.
    const toPocket = wiping ? during(t, 0, stop, .85, .5) : 0
    const carried = wiping && t >= 1 && t < stop - .75
    const toBlades = wiping ? during(t, 1.1, stop - .85, 1.2, 1.15) : 0
    // Where the forceps are in the hand: their rings' middle, and the way their blades run.
    h.inHand('R', fitted.origin, rings)
    h.dirInHand('R', fitted.along, axis)
    if (wiping) {
      h.place('L', pocket, [0, -1, .15], [-1, 0, -.2], toPocket, ragAt)
      const pressure = during(t, 2.3, stop - 2, .45)
      const stroke = .232 + pressure * .062 * Math.sin((t - 2.3) * 2.3)
      wipeAt.copy(rings).addScaledVector(axis, stroke)
      around(wipeAt, axis, ahead0, toBlades)
    }
    // Talking with the free hand; while the patient is hushed it drops, palm in, out of the way of the shanks.
    const talking = (is('talk') || is('stroke')) ? during(t, .4, stop, 1) : 0
    h.place('L', null, [-.3, .2 + .15 * Math.sin(t * 2.4), 1], [-.45, .8 + .2 * Math.sin(t * 2.9), -.3], .8 * talking)
    const lowered = is('hush') ? during(t, .3, stop, 1.1) : 0
    h.place('L', wipeAt.set(.24, .95, .1), [.05, -1, .25], [-1, 0, -.1], lowered)

    if (talking && t > travel) bones.head.rotateX(-.06 * Math.max(0, Math.sin(t * 4.1)))
    fingers('R', fitted.shape, time, dt)
    // The left hand opens to take the gauze from the pocket, shuts on it, and opens again when it is put back.
    const L = wiping && t > .45 && t < stop - .35 ? (t > .85 && t < stop - .75 ? fist : POSES.open)
      : talking > .4 ? POSES.offer : POSES.loose
    fingers('L', L, time, dt, L === fist ? 0 : 1)
    // Eyes on the tool while looking it over and wiping it, on the table while talking.
    let look = 0
    if (is('comfort') || is('ready')) gazeTo.copy(rings).addScaledVector(axis, .25), look = .5 * (1 - (is('comfort') ? during(t - travel, 2.4, 4.2, .6) : 0))
    else if (wiping) gazeTo.copy(rings).addScaledVector(axis, .2), look = .5
    else if (is('talk') || is('stroke') || is('hush')) gazeTo.set(-.1, .95, .75), look = .25
    if (look) gaze.lerp(gazeTo, gaze.lengthSq() ? 1 - Math.exp(-5 * dt) : 1)
    gazing = T.MathUtils.damp(gazing, look, 4, dt)
    if (gaze.lengthSq()) lookAt(self, g.localToWorld(held.copy(gaze)), gazing)
    self.update(time, dt)
    if (talking && t > travel) face({ aa: .25 * Math.max(0, Math.sin(t * 10)) * ease(Math.sin(t * 2.3) + .9), pp: .2 * Math.max(0, Math.sin(t * 7)) })
    g.updateMatrixWorld(true)

    h.inHand('R', fitted.origin, rings)
    h.dirInHand('R', fitted.along, axis)
    if (tool) {
      h.dirInHand('R', fitted.across, spread)
      tool.quaternion.setFromRotationMatrix(basis.makeBasis(spread, axis, flatWay.crossVectors(spread, axis)))
      tool.position.copy(rings)
    }
    rag.visible = carried
    if (carried) {
      // Lock both the long axis and the creases to the grip as the wrist turns.
      h.inHand('L', ragAt, rag.position)
      h.dirInHand('L', acrossPalm, out)
      h.dirInHand('L', palm, inward)
      rag.quaternion.setFromRotationMatrix(basis.makeBasis(inward, out, q.crossVectors(inward, out)))
    }
  })
  // A point given from a bone, in the group's own space.
  function at(bone: T.Object3D, x: number, y: number, z: number, to: T.Vector3) {
    return g.worldToLocal(bone.localToWorld(to.set(x, y, z)))
  }
  return g
}

// Where the scissor-handled forceps sit in a right hand. The rings of the model are 58 mm apart and 25 mm from its
// origin, its blades along +y and its flat in x and y; the figures below are all in the hand joint's space.
function ringFit(self: ReturnType<typeof living>['self']) {
  const apart = .0576
  let shape: HandShape = shaped([.35, .5, .3], [.75, 1.0, .5], [.6, .85, .35], [1.0, 1.15, .6], [.75, .35, .15, .25], .06)
  const ring = self.jointsIn('R', 'ring', shape)
  // The ring sits round the middle part of the ring finger.
  const lower = ring[1].clone().lerp(ring[2], .45), through = ring[2].clone().sub(ring[1]).normalize()
  const down = new T.Vector3(0, -1, 0), centre = new T.Vector3(), across = new T.Vector3(), along = new T.Vector3(), flat = new T.Vector3()
  // The thumb that goes most squarely through the other ring, the rings their own distance apart and the pair
  // lying flat across both digits.
  let best = shape.thumb, score = Infinity
  for (let oppose = .1; oppose <= 1.4; oppose += .1) for (let out = -.2; out <= .91; out += .1)
    for (let bend = -.1; bend <= 1.01; bend += .11) for (let last = -.1; last <= 1.01; last += .22) {
      const thumb: HandShape['thumb'] = [oppose, out, bend, last]
      const j = self.jointsIn('R', 'thumb', { ...shape, thumb })
      centre.copy(j[1]).lerp(j[3], .5)
      across.subVectors(centre, lower)
      const gap = across.length()
      across.normalize()
      along.copy(down).addScaledVector(across, -down.dot(across)).normalize()
      flat.crossVectors(across, along)
      const miss = 40 * Math.abs(gap - apart) + (1 - Math.abs(flat.dot(j[3].sub(j[1]).normalize()))) + 1.5 * (1 - Math.abs(flat.dot(through)))
      if (miss < score) { score = miss; best = thumb }
    }
  shape = { ...shape, thumb: best }
  const thumb = self.jointsIn('R', 'thumb', shape)
  const upper = thumb[1].clone().lerp(thumb[3], .5)
  across.subVectors(upper, lower).normalize()
  along.copy(down).addScaledVector(across, -down.dot(across)).normalize()
  // Should the thumb not quite reach, the pair shifts so that each digit is as deep in its ring as the other.
  const origin = upper.clone().add(lower).multiplyScalar(.5).addScaledVector(along, -.0252)
  // The first finger steadies the thumb's shank near the joint.
  const shank = origin.clone().addScaledVector(across, .019).addScaledVector(along, .085)
  shape = self.fingerTo('R', 'index', shank, shape)
  return { shape, origin, along, across }
}

// A wet flannel folded in three: soft edged, a little uneven, lighter than a slab.
function flannel() {
  const geometry = new T.BoxGeometry(.075, .016, .095, 8, 2, 10)
  const at = geometry.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    const edge = Math.max(Math.abs(x) / .0375, Math.abs(z) / .0475)
    at.setXYZ(i, x * (1 - .08 * (z / .0475) ** 2),
      y * (1 - .55 * edge ** 4) + .0022 * Math.sin(x * 190 + z * 70) * Math.sin(z * 120) - .006 * edge ** 3, z * (1 - .06 * (x / .0375) ** 2))
  }
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, new T.MeshStandardMaterial({ color: '#dfe2dc', roughness: .8 }))
}

function nurse() {
  const { g, self, motion, face, run } = living('nurse', { top: '#f4f4ee', bottom: '#f4f4ee' }, nurseMotion as Clip)
  const { bones } = self
  const h = hands(g, self)
  if (b1Part(bones.head, 'nurse-cap')) bones.head.children[bones.head.children.length - 1].position.y = .152
  const cloth = flannel()
  g.add(cloth)
  // An enamel basin of water on the table by the pillow, where the cloth lies between uses.
  const enamel = new T.MeshStandardMaterial({ color: '#f1f0ea', roughness: .35, side: T.DoubleSide })
  const water = new T.MeshStandardMaterial({ color: '#8fb4bd', roughness: .15, transparent: true, opacity: .8 })
  const basin = new T.Group()
  basin.position.set(.36, .832, .29)
  const wall = new T.Mesh(new T.CylinderGeometry(.092, .068, .058, 24, 1, true), enamel)
  wall.position.y = .029
  const rim = new T.Mesh(new T.TorusGeometry(.092, .006, 6, 24).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: '#2f4a6a', roughness: .4 }))
  rim.position.y = .058
  const floor = new T.Mesh(new T.CircleGeometry(.068, 24).rotateX(-Math.PI / 2), enamel)
  floor.position.y = .003
  const top = new T.Mesh(new T.CircleGeometry(.083, 24).rotateX(-Math.PI / 2), water)
  top.position.y = .036
  basin.add(wall, rim, floor, top)
  const drips = [0, 1, 2].map(() => new T.Mesh(new T.SphereGeometry(.0042, 6, 4).scale(1, 1.7, 1), water))
  g.add(basin, ...drips)
  const v = () => new T.Vector3()
  const q = v(), lying = new T.Vector3(.36, .875, .29), point = v(), theirHand = v(), theirPalm = v(), theirWay = v(), theirWrist = v()
  const brow = v(), crown = v(), crownWay = v(), shoulder = v(), gaze = v(), gazeTo = v(), held = v(), out = v(), along = v(), across = v()
  const basis = new T.Matrix4(), turn = new T.Quaternion(), flat = new T.Quaternion(), group = new T.Quaternion()
  let gazing = 0
  // Where the flannel sits under the fingers, and the tips of the first two.
  const under = new T.Vector3(.031, -.104, -.004)
  const fingers = fingering(self)
  // The flannel lies under the fingers with the thumb beneath its near edge, and is squeezed up into the fist.
  const flannelShape = self.fingerTo('L', 'thumb', new T.Vector3(under.x + .002, under.y + .024, under.z - .046),
    self.wrap('L', block(under, new T.Vector3(.009, .046, .036)), { from: 'flat', most: 'wrapThick', free: 'flatCarry' }))
  // Wrung, it sits further back in the fist than where it lies under the fingers.
  const squeezedAt = new T.Vector3(.036, -.086, -.006)
  const squeezing = closeOn(self, 'L', block(squeezedAt, new T.Vector3(.02, .034, .02)))
  // Two fingertips on the pulse, the others drawn up clear and the thumb behind the wrist.
  const counting = shaped([.3, .4, .22], [.42, .42, .22], [1.05, 1.15, .6], [1.15, 1.2, .65], [.75, .25, .2, .3], .03)
  const rightTips = self.jointsIn('R', 'index', counting)[3].clone().add(self.jointsIn('R', 'middle', counting)[3]).multiplyScalar(.5)
    .addScaledVector(palmOf('R'), .007)
  // Over the patient's hand the fingers curl down round its far edge and the thumb round the near one; under it
  // the other hand lies easier, cupped to it.
  const clasped = shaped([.5, .75, .45], [.6, .8, .5], [.68, .85, .5], [.74, .85, .5], [.85, .2, .3, .4])
  const cradling = shaped([.3, .5, .3], [.38, .58, .32], [.46, .62, .34], [.54, .66, .36], [.45, .25, .15, .25], .04)
  const way = (a: T.Vector3): Way => [a.x, a.y, a.z]
  // Leave the fold in the basin at the same angle as the arriving fingers.
  const basinAngle = Math.atan2(.55, .8)
  flat.setFromAxisAngle(new T.Vector3(0, 1, 0), basinAngle)
  // The 6.4 s brow beat. Close and release while the hand is still at water level.
  // Lift vertically past the rim before turning the wrist or moving across to the pillow.
  const fetch = (t: number) => ({
    basin: during(t, .1, 6.4, .76, .42),
    dip: during(t, .86, 5.98, .24, .21),
    held: during(t, 1.1, 5.77, .23, .2),
    lift: during(t, 1.33, 5.57, .42, .36),
    squeeze: during(t, 1.65, 2.43, .28, .29),
    brow: during(t, 2.38, 5.21, .92, .83),
  })
  run((time, dt) => {
    const kid = patients.find(c => c.g.parent === g.parent)
    const now = motion.apply(time, () => breathe(self, time, 1, 1.45))
    const { beat, t, travel, hold } = now, stop = travel + hold, after = t - travel
    const is = (name: string) => beat === name
    const f = is('brow') ? fetch(t) : null
    g.getWorldQuaternion(group).invert()
    // A direction fixed to one of the patient's bones, as the nurse's room has it.
    const from = (bone: T.Object3D, x: number, y: number, z: number, to: T.Vector3) =>
      to.set(x, y, z).applyQuaternion(bone.getWorldQuaternion(turn)).applyQuaternion(group).normalize()
    const at = (bone: T.Object3D, x: number, y: number, z: number, to: T.Vector3) => g.worldToLocal(bone.localToWorld(to.set(x, y, z)))

    if (kid) {
      const theirs = kid.bones.handR, inward = palmOf('R')
      at(theirs, inward.x * .02, -.075, inward.z * .02, theirHand)
      from(theirs, inward.x, inward.y, inward.z, theirPalm)
      from(theirs, 0, -1, 0, theirWay)
      at(theirs, 0, .025, 0, theirWrist)
      at(kid.bones.head, .012, .108, -.104, brow)
      at(kid.bones.head, .012, .168, -.055, crown)
      from(kid.bones.head, 0, 1, .25, crownWay)
      at(kid.bones.armR, -.01, .03, -.05, shoulder)

      // The right hand holds theirs: palm to palm, fingers across, let go only to stand up straight.
      const holding = is('ready') ? 1 - soft(t / (travel + .3)) : is('comfort') ? soft(t / (travel + .4)) : 1
      // Fingers run on from the forearm, square to the patient's palm.
      across.set(-.15, -.2, 1).addScaledVector(theirPalm, -across.dot(theirPalm)).normalize()
      h.place('R', point.copy(theirHand).addScaledVector(theirPalm, .021), way(across), way(out.copy(theirPalm).negate()), holding)

      // Comfort: the other hand cups theirs from the far side and pats it.
      const cup = is('comfort') ? during(t, .5, stop, 1) : 0
      const pat = Math.max(0, Math.sin(after * 2.6)) ** 2 * during(t, travel + .4, stop - .6, .5)
      h.place('L', point.copy(theirHand).addScaledVector(theirPalm, -.022 - .028 * pat), [.35, .1, 1], way(theirPalm), cup)

      // The brow: the flannel out of the basin, wrung, then dabbed and drawn across.
      if (f) {
        // Solve once along the carry arc so the arm never falls back towards the body clip mid-transfer.
        point.copy(lying)
        point.y += .075 * (1 - f.dip) + .15 * f.lift + .006 * Math.sin(t * 15) * f.squeeze
        const sweep = Math.sin((t - 3.3) * 2.1), lift = Math.max(0, Math.sin((t - 3.3) * 4.2 + 1.2))
        point.lerp(brow.add(q.set(.032 * sweep, .014 + .022 * lift, .012 * sweep)), f.brow)
        point.y += .06 * Math.sin(Math.PI * f.brow)
        along.set(.55, -.55 * f.squeeze, .8).lerp(q.set(.25, -.12, 1), f.brow)
        across.set(-.15 * f.squeeze, -1, -.4 * f.squeeze).lerp(q.set(-.1, -1, .15), f.brow)
        h.place('L', point, way(along), way(across), f.basin, held.copy(under).lerp(squeezedAt, f.squeeze))
      }
      // Talking: a hand laid over theirs, patting in time.
      const laid = is('talk') ? during(t, .3, stop, 1.1) : 0
      h.place('L', point.copy(theirHand).addScaledVector(theirPalm, -.022 - .016 * Math.max(0, Math.sin(after * 3))), [.55, -.15, .85], way(theirPalm), laid)
      // The pulse: their hand passes into the left one, and two right fingertips find the thumb side of the wrist,
      // pressing a little with each count.
      const pulse = is('pulse') ? during(t, .1, stop, 1.3, 1.1) : 0
      h.place('L', point.copy(theirHand).addScaledVector(theirPalm, -.022), [.6, -.1, .8], way(theirPalm), pulse)
      point.copy(theirWrist).addScaledVector(theirWay, .03).addScaledVector(theirPalm, .022 - .0025 * Math.max(0, Math.sin(t * 7.5)))
      h.place('R', point, [.2, -.55, .8], way(out.copy(theirPalm).negate()), pulse, rightTips)
      // Stroking the hair back from the forehead: down and along, then lifted back to start again.
      const stroking = is('stroke') ? during(t, .1, stop, 1.25, 1) : 0
      if (stroking > 0) {
        const u = (Math.max(0, after) / 1.9) % 1, drawn = soft(u / .68), back = soft((u - .68) / .32)
        const run = drawn * (1 - back)
        point.copy(brow).lerp(crown, run)
        point.y += .045 * Math.sin(Math.PI * back) + .008 * Math.sin(Math.PI * run) - .006
        h.place('L', point, way(along.copy(crownWay).add(q.set(.35, 0, .2))), [0, -1, 0], stroking)
      }
      // Hushing: a hand rests on their shoulder and pats slowly.
      const hush = is('hush') ? during(t, .2, stop, 1.1) : 0
      point.copy(shoulder)
      point.y += .022 * Math.max(0, Math.sin(after * 2.2)) ** 2 * during(t, travel + .3, stop - .5, .4)
      h.place('L', point, [.3, -.2, 1], [0, -1, -.1], hush)
    }
    // Otherwise the free hand rests against the apron, turned in.
    const idle = is('look') ? during(t, .2, stop, .9) : is('ready') ? soft(t / travel) : is('comfort') ? 1 - soft(t / .8) : 0
    h.place('L', null, [.25, -1, .25], [-1, 0, -.2], .8 * idle)
    if (is('ready')) h.place('R', null, [-.25, -1, .25], [1, 0, -.2], .8 * soft((t - .7) / 1.2))
    if (is('comfort')) h.place('R', null, [-.25, -1, .25], [1, 0, -.2], .8 * (1 - soft(t / 1)))

    // Eyes on their face, on the wrist while counting, on the basin while wringing, and away when they look round.
    if (kid) {
      const face_ = at(kid.bones.head, 0, .07, -.09, q)
      let look = .5
      if (is('pulse')) gazeTo.copy(t - travel > 2.2 && t - travel < 3.6 ? face_ : theirWrist)
      else if (f && f.basin > .5 && f.brow < .5) gazeTo.copy(basin.position), look = .75
      else gazeTo.copy(face_)
      if (is('look')) look = 0
      else if (is('ready')) look = .15
      gaze.lerp(gazeTo, gaze.lengthSq() ? 1 - Math.exp(-5 * dt) : 1)
      gazing = T.MathUtils.damp(gazing, look, 4, dt)
      lookAt(self, g.localToWorld(held.copy(gaze)), gazing)
    }
    if (is('talk') || is('comfort')) bones.head.rotateX(-.055 * Math.max(0, Math.sin(t * 3.6)) * during(t, travel, stop, .5))
    if (is('look')) bones.head.rotateX(-.12 * Math.max(0, Math.sin(after * 4)) * ease(after / .4) * ease((travel + 2 - t) / .4))

    self.update(time, dt, is('talk') || is('hush') ? .35 : 0)
    if (is('talk') && t > travel) face({ aa: .2 * Math.max(0, Math.sin(t * 9)) * ease(Math.sin(t * 2) + .9), pp: .2 * Math.max(0, Math.sin(t * 6.3)) })
    g.updateMatrixWorld(true)

    // The fingers: open on the way, then closing on what is there.
    const counted = is('pulse') && t > .7 && t < stop - .7
    const holdsR = is('ready') ? t < .3 : is('comfort') ? t > travel * .7 : !is('pulse')
    const squeeze = Math.max(0, Math.sin(t * 2.4)) * (is('comfort') ? .12 : 0)
    const R = kid && holdsR ? mixShapes(clasped, HAND_SHAPES.wrapThin, squeeze) : counted ? counting : POSES.open
    fingers('R', is('ready') && t > 1 ? POSES.loose : R, time, dt, is('ready') && t > 1 ? 1 : 0, 8)
    const stroke_ = Math.sin(after * 3.3)
    const L = f ? mixShapes(POSES.open, mixShapes(flannelShape, squeezing, f.squeeze), f.held)
      : kid && (is('comfort') && t > .9 && t < stop - .5 || is('pulse') && t > 1 && t < stop - .8 || is('talk') && t > .9 && t < stop - .6) ? cradling
      : is('stroke') && t > .5 && t < stop - .5 ? mixShapes(POSES.laid, POSES.cupped, .5 + .5 * stroke_)
      : is('hush') && t > .7 && t < stop - .6 ? POSES.laid
      : is('comfort') || is('pulse') || is('talk') || is('stroke') || is('hush') ? POSES.open : POSES.loose
    fingers('L', L, time, dt, L === POSES.loose ? 1 : 0, f ? 32 : 9)

    // The flannel: lying in the basin, or under the fingers, gathered into the fist while it is wrung.
    const taken = f?.held ?? 0, wrung = f?.squeeze ?? 0
    h.inHand('L', held.copy(under).lerp(squeezedAt, wrung), out)
    cloth.position.lerpVectors(lying, out, taken)
    h.dirInHand('L', h.palm('L'), across)
    h.dirInHand('L', q.set(0, -1, 0), along)
    along.addScaledVector(across, -along.dot(across)).normalize()
    // The top of the fold faces the palm. Keep the drooping corners down as the grip takes over.
    across.negate()
    turn.setFromRotationMatrix(basis.makeBasis(q.crossVectors(across, along), across, along))
    cloth.quaternion.copy(flat).slerp(turn, taken)
    cloth.scale.set(1 - .45 * wrung, 1 + 1.6 * wrung, 1 - .25 * wrung)
    drips.forEach((drip, i) => {
      const fall = (time * 2.6 + i / 3) % 1
      drip.visible = wrung > .6
      drip.position.set(cloth.position.x + .012 * (i - 1), cloth.position.y - .025 - (cloth.position.y - .9) * fall * fall, cloth.position.z)
    })
  })
  return g
}

function patient() {
  const base = {
    who: 'patient' as const, top: '#b4ccc4', bottom: '#b4ccc4', y: .94, lie: true, nod: .1, closed: .9,
    // One hand holds the sheet at their chest, the other grips the edge of the table.
    hands: [[-.17, 1.025, -1.12], [.32, .85, -1.29]] as [[number, number, number], [number, number, number]],
    face: { worry: .9, knit: .35, frown: .55, brows: .4, aa: .12 },
    pose: (b: ReturnType<typeof figure>['bones']) => {
      for (const side of ['L', 'R'] as const) {
        b[`hip${side}`].rotation.set(.98, 0, side === 'L' ? -.1 : .1)
        b[`knee${side}`].rotation.x = -1.02
      }
      b.neck.rotation.set(-.2, .28, 0)
      b.head.rotation.y = .62
    },
  }
  const g = figure(base)
  const { bones, model, reach, update } = g
  // The hand the nurse holds lies on the edge of the drape, palm turned up to theirs.
  const held = hands(g, g.self), fingers = fingering(g.self)
  // Her held hand curls round the nurse's and grips it when the pain comes; the other takes the table's edge,
  // lies spread on her belly, or rests slack over her eyes.
  const clinging = shaped([.55, .65, .4], [.66, .75, .45], [.76, .8, .45], [.82, .85, .45], [.55, .2, .15, .25])
  const clutching = shaped([.85, 1.05, .65], [.95, 1.15, .7], [1.05, 1.2, .7], [1.1, 1.2, .7], [.8, .15, .35, .45])
  const onEdge = shaped([.35, .9, .7], [.4, 1.0, .75], [.45, 1.05, .75], [.55, 1.05, .75], [.45, .35, .25, .4])
  const onBelly = shaped([.2, .4, .25], [.24, .45, .28], [.3, .5, .3], [.36, .55, .32], [.2, .35, .1, .2], .14), rest = new T.Vector3(...base.hands[0])
  patients.push({ g, bones })
  const faces: T.Mesh[] = []
  model.traverse(o => { if ((o as T.Mesh).morphTargetDictionary) faces.push(o as T.Mesh) })
  const length = surgeonMotion.frames.length / surgeonMotion.fps
  // The free hand: from the table edge to the belly when it hurts, over the eyes while waiting, and back.
  const edge = new T.Vector3(...base.hands[1]), belly = new T.Vector3(.1, 1.075, -.95), eyes = new T.Vector3(.06, 1.035, -1.37)
  const hand = new T.Vector3(), elbow = new T.Vector3(), up = new T.Vector3(-1, -.35, -.55)
  onDraw(g, (time, dt) => {
    const at = time % length
    const now = [...nurseMotion.beats].reverse().find(b => b.start <= at)!
    const t = at - now.start
    const of = (name: string) => nurseMotion.beats.find(b => b.name === name)!
    // How far the head has come round to the nurse.
    const span = (name: string) => ease((at - of(name).start) / 1.6)
    const near = span('brow') - span('pulse') + span('stroke') - span('ready')
    bones.neck.rotation.y = .28 - .42 * near
    bones.head.rotation.y = .62 - .95 * near + .05 * Math.sin(time * 1.7)
    bones.head.rotation.x = -.1 + .05 * Math.sin(time * .9)
    // Quick shallow breaths, slower while being soothed.
    const calm = now.name === 'stroke' || now.name === 'hush' ? 1 : 0
    const breath = Math.sin(time * (calm ? 2.1 : 3.1))
    bones.torso.rotation.x = .022 * breath
    bones.torso.scale.set(1 + .012 * breath, 1, 1 + .035 * breath)
    const grip = now.name === 'comfort' || now.name === 'pulse' ? Math.max(0, Math.sin(t * 1.9)) : 0
    held.place('R', rest, [.2, .3, -.93], [-.7, .72, .05], 1)
    fingers('R', mixShapes(clinging, clutching, grip), time, dt, .5)
    // Each move takes a second and a bit, and ends back where it began.
    const move = (from: number, to: number) => ease((at - from) / 1.3) * ease((to - at) / 1.3)
    const hurt = move(of('pulse').start + .3, of('look').start + .6), hide = move(of('look').start + .5, of('stroke').start + 1.2)
    hand.copy(edge).lerp(belly, hurt).lerp(eyes, hide)
    // Lifted clear of the sheet on the way, and pressing while it rests on the belly.
    hand.y += .1 * Math.sin(Math.PI * hurt) + .12 * Math.sin(Math.PI * hide) - .012 * hurt * Math.max(0, Math.sin(time * 2.6))
    // Never quite still: it rubs round where it hurts, and draws across the brow.
    hand.x += .035 * hurt * (1 - hide) * Math.cos(time * 1.7) + .04 * hide * Math.sin(time * 1.5)
    hand.z += .045 * hurt * (1 - hide) * Math.sin(time * 1.7)
    // The elbow swings out and up, clear of the mattress.
    elbow.set(-.45, -1, .25).lerp(up, Math.min(1, 2 * (hurt + hide)))
    reach('L', g.localToWorld(hand), elbow)
    const clench = Math.max(0, Math.sin(time * (hurt > .5 ? 2.6 : .8)))
    fingers('L', mixShapes(mixShapes(mixShapes(onEdge, clutching, .35 * clench), mixShapes(onBelly, clutching, .25 * clench), hurt), POSES.loose, hide), time, dt, .6 + .8 * hide)
    update(time, dt)
    // Eyes shut against it for a while, then open on the nurse.
    const shut = now.name === 'pulse' ? ease((t - 2) / .5) * ease((5 - t) / .5) : now.name === 'stroke' ? ease((t - 2.5) / .8) : now.name === 'hush' ? ease((3 - t) / .8) : 0
    for (const o of faces) {
      const keys = o.morphTargetDictionary!, weights = o.morphTargetInfluences!
      for (const [key, value] of Object.entries(base.face)) if (key in keys) weights[keys[key]] = value * (now.name === 'hush' ? .6 : 1)
      if ('blink' in keys) weights[keys.blink] = Math.max(weights[keys.blink], shut)
      if ('aa' in keys) weights[keys.aa] = .1 + .12 * Math.max(0, breath)
    }
  })
  return g
}

export const operating: Record<string, () => T.Object3D> = { surgeon: doctor, nurse, patient }
