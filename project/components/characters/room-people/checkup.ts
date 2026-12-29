import * as T from 'three'
import { living } from './live'
import { breathe, during, hands, soft } from './hands'
import { lookAt } from '../people/clip'
import { block } from '../people/hand'
import { handTurn } from '../people/pose'
import { POSES, fingering, fistRound, pinching, shaped } from './finger-shapes'
import type { Clip } from '../people/clip'
import doctorMotion from './doctor-motion.json'
import childMotion from './child-motion.json'

// The doctor examines the child on the table: listens to the chest, asks for a big breath, feels the forehead,
// looks down the throat, writes it up, explains and pats their head. The two clips share one timing
// (tools/motion/gestures.py), so they stay in step wherever each is drawn from.
const rubber = new T.MeshStandardMaterial({ color: '#1d1d1f', roughness: .55 })
const chrome = new T.MeshStandardMaterial({ color: '#c6c9c4', metalness: .55, roughness: .3 })
const paper = new T.MeshStandardMaterial({ color: '#ded7c2', roughness: .9 })
const wood = new T.MeshStandardMaterial({ color: '#c9a878', roughness: .7 })

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }
const up = new T.Vector3(0, 1, 0)
// Rises and falls over a stretch of seconds, for one-off moves inside a step.
const bump = (t: number, from: number, to: number) => ease((t - from) / .5) * ease((to - t) / .5)
// Who is on the table, so the doctor's hands can find them.
const patients: { g: T.Object3D, bones: ReturnType<typeof living>['self']['bones'] }[] = []

// A limp tube through some points, as short rods that are only ever moved.
function hose(to: T.Object3D, parts: number, radius: number) {
  const rods = Array.from({ length: parts }, () => {
    const rod = new T.Mesh(new T.CylinderGeometry(radius, radius, 1, 6), rubber)
    to.add(rod)
    return rod
  })
  const curve = new T.CatmullRomCurve3(), a = new T.Vector3(), b = new T.Vector3()
  return (...points: T.Vector3[]) => {
    curve.points = points
    rods.forEach((rod, i) => {
      curve.getPoint(i / parts, a)
      curve.getPoint((i + 1) / parts, b)
      b.sub(a)
      rod.position.copy(a).addScaledVector(b, .5)
      rod.scale.y = b.length() * 1.08
      rod.quaternion.setFromUnitVectors(up, b.normalize())
    })
  }
}

function doctor() {
  const { g, self, motion, face, run } = living('clerk', { top: '#e4e2da' }, doctorMotion as Clip)
  const { bones } = self
  const h = hands(g, self)
  const mesh = (geometry: T.BufferGeometry, material: T.Material) => {
    const o = new T.Mesh(geometry, material)
    g.add(o)
    return o
  }
  const piece = mesh(new T.CylinderGeometry(.035, .03, .02, 20), chrome)
  const stick = mesh(new T.BoxGeometry(.018, .004, .15), wood)
  const pad = mesh(new T.BoxGeometry(.1, .008, .14), paper), pencil = mesh(new T.CylinderGeometry(.0042, .0042, .13, 8), rubber)
  const ears = [hose(g, 8, .006), hose(g, 8, .006)], line = hose(g, 22, .007)
  const v = () => new T.Vector3()
  const neck = v(), join = v(), end = v(), sag = v(), q = v(), held = v(), tip = v(), pinched = v()
  const across = v(), along = v(), normal = v(), basis = new T.Matrix4(), turn = new T.Quaternion(), flat = new T.Quaternion()
  // A point given from a bone, in the group's own space.
  const at = (bone: T.Object3D, x: number, y: number, z: number, out: T.Vector3) => g.worldToLocal(bone.localToWorld(out.set(x, y, z)))
  const fingers = fingering(self)
  // The tongue stick is flat, pinched between thumb and first finger. The pencil is held the same way, with the
  // middle finger coming up under it.
  const stickGrip = pinching(self, 'R', .002), pencilGrip = pinching(self, 'R', .0055)
  pencilGrip.shape = self.fingerTo('R', 'middle', pencilGrip.at.clone().add(new T.Vector3(0, -.002, .013)), pencilGrip.shape)
  // The pencil leaves the pads back over the hollow between thumb and first finger.
  const web = self.jointsIn('R', 'thumb', pencilGrip.shape)[0].clone().add(self.jointsIn('R', 'index', pencilGrip.shape)[0]).multiplyScalar(.5)
  web.sub(pencilGrip.at)
  const pencilBack = web.addScaledVector(pencilGrip.apart, -web.dot(pencilGrip.apart)).normalize()
  // While writing that way leans back from the page; the hand is turned from a writing position until it does.
  const penWay = new T.Vector3(-.42, .72, -.55).normalize()
  const f0 = new T.Vector3(.55, -.45, .7).normalize(), p0 = new T.Vector3(.55, -.8, -.25).normalize()
  const lean = new T.Quaternion().setFromUnitVectors(pencilBack.clone().applyQuaternion(handTurn('R', f0, p0)), penWay)
  const penFingers = f0.applyQuaternion(lean).toArray(), penPalm = p0.applyQuaternion(lean).toArray()
  // The pad lies on the left palm: the fingers come up only as far as its underside and the thumb over its edge.
  const under = new T.Vector3(.027, -.098, .012)
  const padShape = self.fingerTo('L', 'thumb', new T.Vector3(under.x + .006, under.y + .03, under.z - .052),
    self.wrap('L', block(under, new T.Vector3(.004, .07, .05)), { from: 'flat', most: 'flatCarry', free: 'flatCarry' }))
  // The stethoscope's disc is under the pads of the first two fingers, which hold it flat to the chest, the thumb
  // at its rim.
  const disc = shaped([.16, .24, .12], [.2, .3, .15], [.3, .4, .2], [.55, .65, .35], [.7, .4, .05, .15], .08)
  const discAt = self.jointsIn('R', 'index', disc)[2].clone().add(self.jointsIn('R', 'middle', disc)[2]).multiplyScalar(.5)
    .addScaledVector(h.palm('R'), .019)
  const discShape = self.fingerTo('R', 'thumb', discAt.clone().add(new T.Vector3(0, -.004, -.04)), disc)
  const hang = v(), taken = v(), chest = v(), shoulder = v(), brow = v(), cheek = v(), mouth = v(), crown = v(), pocket = v(), hip = v(), page = v(), point = v()
  const gaze = v(), gazeTo = v()
  let gazing = 0

  // Where the chest is listened to, in each step, from the child's chest.
  const places: Record<string, [number, number]> = { listen1: [-.05, .19], listen2: [.05, .19], breathe: [.01, .16], listen3: [-.02, .1] }
  const order = ['listen1', 'listen2', 'breathe', 'listen3']
  // The disc is set down, slid a little, lifted and set down again, never jumping from one place to the next.
  function chestSpot(beat: string, t: number, travel: number) {
    // Each step leaves from where the one before ended, after its own slide.
    const i = order.indexOf(beat), from = places[order[i < 0 ? 3 : Math.max(0, i - 1)]]
    const last = i === 0 ? from : [from[0] + .03, from[1] - .028], here = i < 0 ? last : places[beat]
    const s = soft(t / (travel + .2)), half = soft((t - travel - 1.7) / .7)
    const x = last[0] + (here[0] - last[0]) * s + (beat in places ? .03 * half : 0)
    const y = last[1] + (here[1] - last[1]) * s - (beat in places ? .028 * half : 0)
    const lift = (i > 0 ? Math.sin(Math.PI * s) * .03 : 0) + Math.sin(Math.PI * half) * .025
    return [x, y, lift]
  }

  run((time, dt) => {
    const kid = patients.find(c => c.g.parent === g.parent)?.bones
    const now = motion.apply(time, () => breathe(self, time))
    const { beat, t, travel, hold } = now, stop = travel + hold, held_ = t - travel
    const is = (name: string) => beat === name
    at(bones.torso, -.08, .27, -.14, pocket)
    at(bones.hips, -.19, -.02, -.04, hip)

    // Out to the shirt or trouser pocket for a thing, and back with it at the end of the step.
    const fetchStick = is('throat') ? soft(t / .8) * (1 - soft((t - .95) / 1)) + soft((t - stop + 1) / 1) : 0
    // The hand is already at the pocket with the stick as the writing begins.
    const fetchPen = is('write') ? 1 - soft((t - 1.25) / 1.1) + soft((t - stop + 1.2) / 1.2) : is('tell') ? 1 - soft(t / 1) : 0
    const hasStick = is('throat') && t > .8
    const hasPad = is('write') && t > 1.15

    // The disc is taken from where it hangs while they wait for the next child, and laid back there when the chest
    // has been heard.
    at(bones.torso, .05, .1, -.162, hang)
    const take = is('ready') ? soft((t - .5) / 1.2) : is('listen1') ? 1 - soft(t / travel)
      : is('forehead') ? soft(t / 1.1) * (1 - soft((t - 1.5) / .9)) : 0
    const carried = is('ready') ? soft((t - 1.7) / .15) : is('forehead') ? 1 - soft((t - 1.2) / .25) : order.includes(beat) ? 1 : 0

    let pieceHeld = is('ready') ? soft((t - 1.8) / .9) : 0
    if (kid) {
      at(kid.armR, -.012, .026, -.012, shoulder)
      at(kid.head, .008, .098, -.096, brow)
      at(kid.head, .082, .045, -.035, cheek)
      at(kid.head, 0, .014, -.082, mouth)

      // The right hand: the disc on the chest.
      const listening = order.includes(beat)
      if (listening || is('forehead')) {
        const [x, y, lift] = chestSpot(beat, t, travel)
        at(kid.torso, x, y, -.105, chest)
        chest.z += .006 + lift
        pieceHeld = is('forehead') ? 1 - soft(t / 1.1) : 1
        h.place('R', chest, [.45, .7, .45], [-.15, -.15, 1], is('listen1') ? soft(t / travel) : pieceHeld, discAt)
      }
      // The left hand on the child's shoulder while listening, then to their brow, then to their cheek.
      const onShoulder = is('listen1') ? soft((t - .4) / 1.1) : is('listen2') ? 1 : is('breathe') ? 1 - soft(t / 1.1)
        : is('listen3') ? soft(t / 1.1) : is('forehead') ? 1 - soft(t / .9) : 0
      h.place('L', shoulder, [-.25, -.15, 1], [0, -1, .15], onShoulder)
      const onBrow = is('forehead') ? soft((t - .15) / 1.2) : is('throat') ? 1 - soft(t / 1) : 0
      h.place('L', brow, [-.72, .66, .2], [0, -.1, 1], onBrow)
      const onCheek = is('throat') ? soft((t - .3) / 1.1) : is('write') ? 1 - soft(t / 1.1) : 0
      h.place('L', cheek, [-.1, .45, .89], [-1, .05, .1], onCheek)
    }
    // The stick: out of the breast pocket, to the mouth, pressed down a little, and back.
    const toMouth = is('throat') ? soft((t - .85) / 1) * (1 - soft((t - stop + 1) / .9)) : 0
    if (toMouth > 0) {
      point.copy(mouth).add(q.set(-.048, -.012 - .006 * Math.max(0, Math.sin(held_ * 2.1)), -.105))
      h.place('R', point, [.42, -.12, .9], [1, -.25, -.45], toMouth, stickGrip.at)
    }
    h.place('R', pocket, [.75, -.62, -.2], [0, -.1, -1], Math.min(1, fetchStick), stickGrip.at)

    // Writing: the pad lies on the left palm, the pencil is held over it between thumb and fingers.
    const writing = is('write') ? soft((t - 1.2) / 1.2) * (1 - soft((t - stop + 1.2) / 1.1)) : 0
    if (writing > 0) h.place('L', point.set(.09, 1.13 + .008 * Math.sin(t * .9), .27), [-.78, .1, .62], [.05, .92, -.4], writing, under)
    const fetchPad = is('write') ? soft(t / 1.15) * (1 - soft((t - 1.25) / 1.1)) + soft((t - stop + 1.2) / 1.2) : is('tell') ? 1 - soft(t / 1.1) : 0
    h.place('L', hip, [.05, -1, .15], [-1, 0, 0], Math.min(1, fetchPad))
    h.inHand('L', under, page)
    h.dirInHand('L', h.palm('L'), normal)
    h.dirInHand('L', q.set(0, -1, 0), along)
    along.addScaledVector(normal, -along.dot(normal)).normalize()
    across.crossVectors(normal, along)
    // The point runs along a line in bursts, hops back for the next, and rests while they look up.
    const up_ = is('write') ? during(t - travel, 2.2, 3.9, .5) : 0
    const line_ = (t * .45) % 1, run_ = soft(line_ / .85) * (1 - soft((line_ - .85) / .15))
    tip.copy(page)
      .addScaledVector(across, -.028 + .055 * run_ + .0025 * Math.sin(t * 17) * (1 - up_))
      .addScaledVector(along, .035 - .014 * (Math.floor(t * .45) % 5) + .003 * Math.sin(t * 23) * (1 - up_))
      .addScaledVector(normal, .007 + .03 * up_)
    if (writing > 0) h.place('R', point.copy(tip).addScaledVector(penWay, .055), penFingers, penPalm, writing, pencilGrip.at)
    h.place('R', pocket, [.75, -.62, -.2], [0, -.1, -1], Math.min(1, fetchPen), pencilGrip.at)

    // Telling: the palms turn up towards the child as they explain.
    if (is('tell')) {
      const open = during(t, .5, stop, 1.1)
      h.place('R', null, [.15, .12 + .12 * Math.sin(t * 2.2), 1], [.55, .75 + .2 * Math.sin(t * 3.1), -.3], .85 * open)
      h.place('L', null, [-.15, .02, 1], [-.6, .7, -.3], .55 * open * soft((t - 1.4) / 1))
    }
    if (kid) {
      // Two or three slow strokes over the crown, then the hand comes down to rest on the child's shoulder.
      const rest = is('pat') ? soft((held_ - 1.3) / .8) : is('ready') ? 1 : 0
      const onCrown = is('pat') ? soft((t - .1) / travel) : 0
      if (onCrown > 0 && rest < 1) {
        const stroke = Math.sin(Math.max(0, held_) * 4.6)
        at(kid.head, .004, .142 + .01 * Math.max(0, stroke), -.01 + .032 * Math.cos(Math.max(0, held_) * 4.6), crown)
        h.place('R', crown, [.25, -.12 - .15 * stroke, .96], [0, -1, .05], onCrown)
      }
      const release = is('ready') ? 1 - soft(t / 1.1) : 1
      h.place('R', at(kid.armL, .004, .03, -.012, point), [.28, -.25, .92], [.1, -1, -.2], rest * release)
    }
    // Waiting for the next thing: hands loosely together.
    const together = is('ready') ? soft((t - .4) / 1) : is('listen1') ? 1 - soft(t / .9) : 0
    h.place('R', null, [.55, -.2, .8], [1, .2, -.1], .8 * together)
    h.place('L', null, [-.55, -.25, .8], [-1, .1, -.2], .8 * together)
    h.place('R', hang, [.8, .35, .5], [.25, -.15, -1], take, discAt)

    // Eyes to the work: the chest, the child's face, the page, back to the child.
    let look = 0
    if (kid) {
      const face_ = at(kid.head, 0, .06, -.08, q)
      if (order.includes(beat)) gazeTo.copy(beat === 'breathe' ? face_ : chest), look = beat === 'breathe' ? .55 : .3
      else if (is('write')) gazeTo.copy(page).lerp(face_, up_), look = .55
      else if (is('forehead') || is('tell') || is('pat') || is('throat')) gazeTo.copy(face_), look = .55
      else gazeTo.copy(face_), look = .25
      gaze.lerp(gazeTo, gaze.lengthSq() ? 1 - Math.exp(-6 * dt) : 1)
      gazing = T.MathUtils.damp(gazing, look, 4, dt)
      lookAt(self, g.localToWorld(held.copy(gaze)), gazing)
    }
    // A nod as the news is given.
    if (is('tell')) bones.head.rotateX(-.07 * Math.max(0, Math.sin(t * 4.4)) * during(t, travel, stop, .5))
    // Each hand opens on the way to a thing and closes on it once it is there.
    const L = is('write') ? (t < .7 ? POSES.open : t < stop - .25 ? padShape : POSES.open)
      : is('tell') ? (t < 1.3 ? POSES.loose : POSES.offer)
      : is('listen2') || is('listen1') && t > .9 || is('breathe') && t < .6 || is('listen3') && t > .5 ? POSES.laid
      : is('forehead') && t > .3 || is('throat') && t < .4 ? POSES.laid
      : is('throat') && t > .5 && t < stop - .3 || is('write') ? POSES.cupped : POSES.loose
    const R = is('throat') ? (t < .65 ? POSES.open : stickGrip.shape)
      : is('write') ? (t < .8 ? POSES.open : pencilGrip.shape)
      : is('tell') ? (t < .8 ? POSES.open : POSES.offer)
      : is('pat') ? (held_ < 1.3 ? POSES.cupped : POSES.laid)
      : order.includes(beat) ? discShape
      : is('forehead') ? (t < 1.25 ? discShape : POSES.open)
      : is('ready') ? (t > 1.75 ? discShape : t > .9 ? POSES.open : POSES.loose) : POSES.loose
    fingers('L', L, time, dt, L === padShape ? 0 : L === POSES.laid ? .5 : 1)
    fingers('R', R, time, dt, R === POSES.loose || R === POSES.offer ? 1 : 0)
    self.update(time, dt, beat === 'pat' || beat === 'tell' ? .5 * ease(t / 1.2) : 0)
    if (beat === 'tell' || beat === 'breathe') face({ aa: .28 * Math.max(0, Math.sin(t * 11)) * ease(Math.sin(t * 2.3) + .9), pp: .2 * Math.max(0, Math.sin(t * 7)) })
    g.updateMatrixWorld(true)

    // The stethoscope: the piece is in their fingers while they listen and hangs on their chest otherwise.
    // Where the two ear tubes meet, clear of the shirt front.
    at(bones.torso, 0, .34, -.128, join)
    h.inHand('R', discAt, held)
    h.dirInHand('R', h.palm('R'), normal)
    end.copy(taken.copy(hang)).lerp(held, carried)
    piece.position.copy(end)
    flat.setFromEuler(new T.Euler(Math.PI / 2, 0, 0))
    turn.setFromUnitVectors(up, normal)
    piece.quaternion.copy(flat).slerp(turn, carried)
    sag.copy(join).lerp(end, .5).y -= .11
    // The slack hangs in front of the body, not through it.
    bones.torso.worldToLocal(g.localToWorld(sag)).z = Math.min(sag.z, -.17)
    g.worldToLocal(bones.torso.localToWorld(sag))
    line(join, sag, end)
    for (const [i, side] of [-1, 1].entries()) ears[i](at(bones.neck, side * .07, .02, .02, neck).lerp(at(bones.head, side * .072, .075, -.015, v()), pieceHeld), at(bones.torso, side * .068, .45, -.085, v()), join)

    // The stick runs from the fingers to the child's mouth.
    stick.visible = hasStick
    if (stick.visible) {
      h.inHand('R', stickGrip.at, pinched)
      // Coming out of the pocket it stands up; near the child it points at the mouth.
      along.set(.1, 1, .1).normalize().lerp(q.copy(mouth).sub(pinched).normalize(), toMouth).normalize()
      stick.position.copy(pinched).addScaledVector(along, .055)
      // Its flat faces lie on the two pads.
      h.dirInHand('R', stickGrip.apart, normal)
      normal.addScaledVector(along, -normal.dot(along)).normalize()
      stick.quaternion.setFromRotationMatrix(basis.makeBasis(across.crossVectors(normal, along), normal, along))
    }
    // The pad and pencil come out of the pockets and go back into them.
    pad.visible = hasPad
    pencil.visible = hasPad
    h.dirInHand('L', h.palm('L'), normal)
    h.dirInHand('L', q.set(0, -1, 0), along)
    along.addScaledVector(normal, -along.dot(normal)).normalize()
    across.crossVectors(normal, along)
    pad.position.copy(h.inHand('L', under, page))
    pad.quaternion.setFromRotationMatrix(basis.makeBasis(across, normal, along))
    if (pencil.visible) {
      h.inHand('R', pencilGrip.at, pinched)
      // It rides in the fingers; the hand is turned so that its point is on the page while writing.
      h.dirInHand('R', pencilBack, along)
      pencil.position.copy(pinched).addScaledVector(along, .012)
      pencil.quaternion.setFromUnitVectors(up, along)
    }
  })
  return Object.assign(g, { bones })
}

// A paper pinwheel on a stick, to keep a child's hands busy.
function pinwheel() {
  const g = new T.Group(), wheel = new T.Group()
  const rod = new T.Mesh(new T.CylinderGeometry(.005, .005, .2, 8), wood)
  rod.position.y = .09
  wheel.position.set(0, .19, .012)
  const vane = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, .075, 0, 0, .04, .045, .012], 3))
  vane.computeVertexNormals()
  for (const [i, color] of ['#c8392b', '#e8b62c', '#2f7a8c', '#4f8a45'].entries()) {
    const sheet = new T.Mesh(vane, new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .2, roughness: .8, side: T.DoubleSide }))
    sheet.rotation.z = i * Math.PI / 2
    wheel.add(sheet)
  }
  g.add(rod, wheel)
  return { g, wheel }
}

function child() {
  const { g, self, motion, face, run } = living('boy', { top: '#c8b28a', bottom: '#3f5c78', face: 'clinic-child-patient' },
    childMotion as Clip, .27)
  const { bones } = self
  // A six-year-old's head is a larger share of the height than a grown model scaled down.
  bones.head.scale.multiplyScalar(1.11)
  patients.push({ g, bones })
  const mouth = new T.Vector3()
  let spin = 0
  const toy = pinwheel(), palm = new T.Vector3(), h = hands(g, self)
  g.add(toy.g)
  // The stick runs up through the left fist, thumb uppermost.
  const fingers = fingering(self), size = bones.handL.getWorldScale(new T.Vector3()).x
  // Just past a child's knuckles, clear of the palm by the stick.
  const inFist = self.jointsIn('L', 'middle', POSES.loose)[0].clone().addScaledVector(h.palm('L'), .0115 + .005 / size)
  inFist.y -= .006
  // The thumb comes over the stick and lies on the first finger.
  const fist = self.fingerTo('L', 'thumb', inFist.clone().addScaledVector(h.palm('L'), .012 / size).add(new T.Vector3(0, -.006, -.014)),
    fistRound(self, 'L', inFist, .005 / size))
  const shaft = new T.Vector3(), front = new T.Vector3(), side = new T.Vector3(), basis = new T.Matrix4()
  // Held up to blow while taking the big breath, and to play with while the doctor writes and explains.
  const raised = (beat: string, t: number, travel: number, hold: number) =>
    beat === 'breathe' || beat === 'write' ? ease(t / travel) * ease((travel + hold - t) / .8) : 0
  run((time, dt) => {
    const now = motion.apply(time, (now, left, right) => {
      const t = now.t, held = t - now.travel, work = ease(held / .5) * ease((now.hold - held) / .4)
      // Shows where it hurts while the doctor explains.
      if (now.beat === 'tell') {
        const point = bump(held, .3, 2.4)
        self.model.worldToLocal(bones.head.localToWorld(mouth.set(.015, -.045, -.085)))
        right.lerp(mouth, point)
        right.z -= .012 * Math.sin(t * 9) * point
      }
      const lift = raised(now.beat, t, now.travel, now.hold)
      if (lift) {
        self.model.worldToLocal(bones.head.localToWorld(mouth.set(-.14, -.2, -.14)))
        left.lerp(mouth, lift)
        // Waved about between puffs.
        if (now.beat === 'write') left.x -= .05 * Math.sin(t * 2.3) * lift, left.y += .02 * Math.sin(t * 4.6) * lift
      }
      // A flinch at the cold disc.
      if (now.beat === 'listen1') left.y += .05 * bump(t - now.travel * .8, 0, 1.1), right.y += .05 * bump(t - now.travel * .8, 0, 1.1)
    })
    const beat = now.beat, t = now.t, held = t - now.travel
    const settled = ease(held / .5) * ease((now.hold - held) / .4)
    // Breathing, and one great breath when asked.
    const great = beat === 'breathe' ? Math.sin(Math.PI * ease(held / 2.6)) : 0
    const flinch = beat === 'listen1' ? bump(t - now.travel * .8, 0, 1.1) : 0
    bones.torso.rotateX(.018 * Math.sin(time * 1.9) + .09 * great + .09 * flinch)
    // While the doctor listens: peeps down at the cold disc, looks away across the room, then back.
    if (beat === 'listen1' || beat === 'listen2') bones.head.rotateX(-.3 * bump(t - now.travel, 1.6, 3.4))
    if (beat === 'listen2' || beat === 'listen3') {
      const away = bump(t - now.travel, beat === 'listen2' ? 3 : .8, beat === 'listen2' ? 4.2 : 2.6)
      bones.head.rotateY((beat === 'listen2' ? -.45 : .55) * away)
      // And squirms.
      bones.torso.rotateZ(.05 * Math.sin(held * 3.1) * settled)
    }
    // Hands lie along the thighs.
    bones.handL.rotation.set(-.3, 0, 0)
    bones.handR.rotation.set(-.3, 0, 0)
    bones.torso.scale.set(1 + .035 * great, 1, 1 + .06 * great)
    // Legs swing when nothing is being asked.
    const swing = beat === 'write' || beat === 'tell' || beat === 'ready' ? ease(t / 1.5) * ease((now.travel + now.hold - t) / .8) : 0
    bones.kneeL.rotateX(.3 * Math.sin(time * 4.2) * swing)
    bones.kneeR.rotateX(.3 * Math.sin(time * 4.2 + 2.4) * swing)
    // A nod to what the doctor says, and a shoulder shrug under the pat.
    if (beat === 'tell') bones.head.rotateX(-.13 * Math.max(0, Math.sin(held * 3.4)) * settled)
    if (beat === 'pat') bones.head.rotateZ(.08 * Math.sin(held * 7) * settled * ease((1.6 - held) / .3))
    // Puffs at it: hard for the big breath, now and then while waiting.
    const lift = raised(beat, t, now.travel, now.hold)
    const puff = lift * (beat === 'breathe' ? ease((held - 1.1) / .4) : ease(Math.sin(held * 1.9) * 3 - 1))
    g.updateMatrixWorld(true)
    shaft.set(-.15 * (1 - lift), 1, .4 * (1 - lift)).normalize()
    front.set(-.45, 0, .9).addScaledVector(shaft, -front.dot(shaft)).normalize()
    side.copy(front).applyAxisAngle(shaft, -.5 * Math.PI)
    h.turnWrist('L', [front.x, front.y, front.z], [side.x, side.y, side.z], 1)
    fingers('L', fist, time, dt)
    fingers('R', beat === 'tell' && held > .3 && held < 2.4 ? POSES.laid : POSES.loose, time, dt, 1.4)
    self.update(time, dt, beat === 'pat' ? settled : beat === 'ready' ? .4 : lift * (1 - puff))
    face({
      aa: Math.max(beat === 'throat' ? .9 * settled : beat === 'breathe' ? .45 * great * (1 - puff) : 0, .22 * puff),
      worry: beat === 'throat' || beat === 'listen1' ? .3 : beat === 'pat' ? 0 : .12,
    })
    g.updateMatrixWorld(true)
    // Upright when held up, leaning over the knees otherwise: it goes where the fist points it, its face turned so
    // it can be seen from the side.
    h.dirInHand('L', side.set(0, 0, -1), shaft)
    front.set(-.78, 0, .62).addScaledVector(shaft, -front.dot(shaft)).normalize()
    toy.g.quaternion.setFromRotationMatrix(basis.makeBasis(side.crossVectors(shaft, front), shaft, front))
    toy.g.position.copy(h.inHand('L', inFist, palm)).addScaledVector(shaft, -.035)
    spin += dt * (.6 + 16 * puff + (beat === 'write' ? 3 * lift : 0))
    toy.wheel.rotation.z = spin
  })
  return g
}

export const checkup: Record<string, () => T.Object3D> = { doctor, childpatient: child }
