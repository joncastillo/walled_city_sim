// The woman washing at the South Street standpipe: squats on a low stool to scrub and wring, rises to stretch
// and rinse under the tap, and looks up at whoever stops. The body comes from washer-motion.json
// (tools/motion/gestures.py); the strokes, the cloth and the greeting are laid over it here.
import * as T from 'three'
import { random } from '../../../../engine/objects'
import { FINGERS } from './hand'
import { canvasMap } from '../../../materials/canvas-map'
import { HAND_SHAPES, mixShapes, person, rod, type HandShape } from '.'
import { lookAt, player, turnIn, turnWrist, type Clip } from './clip'
import { fingerPlay, idle, lipsOf, mirrored, pinchOf } from './finger-play'
import { gripAt, lay } from './hand-track'
import { holdOf, palmOf } from './pose'
import type { Side } from './skeleton'
import { drinking, mug } from './mug'
import motion from './washer-motion.json'
import plan from './washer-plan.json'

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }
// Half way through the rinse the cloth is squeezed out under the tap, then let open again. held: seconds in place.
const squeezed = (held: number) => ease((held - 1) / .9) * ease((3.5 - held) / .9)
// No two strokes quite alike: where the scrubbing is in its stroke, and a wring's twist, ease and twist (-1 to 1).
const stroke = (t: number) => t * 6.4 + .9 * Math.sin(t * 1.7)
const twisting = (t: number) => Math.sin(t * 3.2 + .7 * Math.sin(t * 1.3))

// Ease the outside fingers first. Keep the thumb and index seated while the others take a fresh grip.
function knead(bunch: HandShape, open: HandShape, phase: number, weight: number) {
  const release = (i: number) => weight * (.09 + .08 * i) * (.5 + .5 * Math.sin(phase + i * .38))
  const shape = mixShapes(bunch, open, release(0))
  FINGERS.forEach((finger, i) => {
    const bend = shape[finger]
    const amount = release(i)
    for (let j = 0; j < bend.length; j++) bend[j] = T.MathUtils.lerp(bunch[finger][j], open[finger][j], amount)
  })
  return shape
}

// A wet garment hanging between two points, twisted as it is wrung.
function garment() {
  const along = 36, round = 20
  const geometry = new T.PlaneGeometry(1, 1, along, round)
  // Worn red bands, finer cross threads and a tightly woven border.
  const towel = canvasMap(512, 512, c => {
    const grain = random(78)
    c.fillStyle = '#c8c2af'
    c.fillRect(0, 0, 512, 512)
    c.fillStyle = '#973c32'
    for (const x of [48, 432]) {
      c.fillRect(x, 0, 32, 512)
      c.fillRect(x < 256 ? 92 : 408, 0, 12, 512)
    }
    for (let y = 24; y < 512; y += 72) {
      c.fillStyle = '#725c4438'
      c.fillRect(0, y, 512, 4)
      c.fillRect(0, y + 7, 512, 2)
    }
    for (let i = 0; i < 512; i += 3) {
      c.fillStyle = '#49312418'
      c.fillRect(0, i, 512, 1)
      c.fillStyle = '#fff9dc24'
      c.fillRect(i, 0, 1, 512)
    }
    for (let i = 0; i < 46000; i++) {
      c.fillStyle = grain() < .5 ? '#4c38232c' : '#fffce644'
      c.fillRect(grain() * 512, grain() * 512, 1.5, 2.5)
    }
    for (let edge = 0; edge < 4; edge++) {
      c.fillStyle = '#47332440'
      c.fillRect(0, 9, 512, 2)
      c.fillStyle = '#fffbe380'
      for (let x = 0; x < 512; x += 6) c.fillRect(x, 7, 4, 1.5)
      c.translate(512, 0)
      c.rotate(Math.PI / 2)
    }
  })
  const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({
    map: towel, bumpMap: towel, bumpScale: .00012, roughness: .64, side: T.DoubleSide,
  }))
  mesh.frustumCulled = false
  // Rewritten every frame, so the batcher must leave it alone.
  geometry.userData.live = true
  const at = geometry.getAttribute('position') as T.BufferAttribute
  // The points run across the width first, so the pattern's coordinates are laid out to match.
  const uv = geometry.getAttribute('uv')
  for (let i = 0; i <= along; i++) for (let j = 0; j <= round; j++) uv.setXY(i * (round + 1) + j, i / along, j / round)
  const span = new T.Vector3(), side = new T.Vector3(), up = new T.Vector3(0, 1, 0), p = new T.Vector3()
  // sag: metres the middle hangs. wide: its width lying flat. drop: how far it hangs below the hands.
  // roll: 0 is a sheet, 1 a wrung roll with twist turns along it. gather: how far each short end is bunched
  // into the hand that has it.
  // The loose part follows the hands a moment late.
  const late = new T.Vector3(), trail = new T.Vector3()
  function shape(a: T.Vector3, b: T.Vector3, sag: number, wide: number, drop: number, roll: number, twist: number, ripple: number, floor: number, gather: number, dt: number) {
    p.addVectors(a, b).multiplyScalar(.5)
    if (late.distanceTo(p) > .4) late.copy(p)
    late.lerp(p, 1 - Math.exp(-11 * dt))
    trail.subVectors(late, p).clampLength(0, .09)
    span.copy(b).sub(a)
    side.crossVectors(span, up).normalize()
    const length = span.length()
    for (let i = 0; i <= along; i++) {
      const u = i / along, hang = Math.sin(Math.PI * u)
      const bunched = gather * (1 - ease(Math.min(u, 1 - u) / .22)), open = 1 - .96 * bunched
      const line = a.y + span.y * u
      const loose = ease((Math.min(u, 1 - u) * length - .068) / .05)
      for (let j = 0; j <= round; j++) {
        const v = j / round - .5, around = 2 * Math.PI * (j / round + twist * u)
        p.copy(a).addScaledVector(span, u)
        p.y -= sag * hang * (1 - roll * (1 - .25 * loose))
        // A sheet: folds across it, its lower part hanging from the two pinched corners.
        const fold = Math.sin(19 * u + 4 * v + ripple) * .014 + .004 * Math.sin(43 * u - 5 * v + ripple)
        const free = 1 - bunched * (1 - ease((v + .5) * 5))
        const width = T.MathUtils.lerp(open, free, drop * 1.6) * free
        p.addScaledVector(side, width * (1 - roll) * (v * wide * (1 - drop * 2) + fold * (1 + 2 * drop)))
        p.y -= (1 - roll) * (v + .5) * drop * (.75 + .25 * hang + .06 * Math.sin(13 * u + ripple))
        // A roll: thick in the middle, ridged by the twist.
        const radius = roll * (.024 + .012 * loose) * (1 + (.06 + .12 * loose) * Math.sin(3 * around))
        p.addScaledVector(side, radius * Math.cos(around))
        p.y += radius * Math.sin(around)
        // The hanging part falls in pleats and swings behind.
        const low = (1 - roll) * (v + .5)
        p.addScaledVector(side, open * low * drop * .13 * Math.sin(16 * u + .25 * ripple))
        // A flick runs down the loose cloth, wider the further from the hands; its hem hangs unevenly and narrower.
        p.addScaledVector(side, low * low * drop * .11 * Math.sin(7 * v - ripple + 2.5 * u))
        p.addScaledVector(span, low * drop * .22 * (.5 - u))
        p.y -= low * drop * .07 * Math.sin(8 * u + .6) * Math.sin(3.1 * u)
        p.addScaledVector(trail, free * (low * (.6 + 1.4 * drop) + .5 * hang * (1 - roll)))
        // What would go below the water bunches on it.
        const under = T.MathUtils.lerp(floor, Math.min(floor, line), bunched)
        if (p.y < under) p.y = under + .004 * Math.sin(29 * u + 11 * v) * (1 - bunched)
        at.setXYZ(i * (round + 1) + j, p.x, p.y, p.z)
      }
    }
    at.needsUpdate = true
    geometry.computeVertexNormals()
  }
  geometry.setIndex(Array.from({ length: along * round * 6 }, (_, k) => {
    const cell = Math.floor(k / 6), i = Math.floor(cell / round), j = cell % round
    const a = i * (round + 1) + j, b = a + round + 1
    return [a, b, a + 1, a + 1, b, b + 1][k % 6]
  }))
  // Find the underside of the roll or the hanging hem at this point along the towel.
  function underside(u: number, out: T.Vector3) {
    const start = Math.round(u * along) * (round + 1)
    let lowest = start
    for (let j = 1; j <= round; j++) if (at.getY(start + j) < at.getY(lowest)) lowest = start + j
    out.fromBufferAttribute(at, lowest)
  }
  return { mesh, shape, underside }
}

// Foam worked up round the hands and water running off the washing, so each job can be told from across the street.
function water(cloth: ReturnType<typeof garment>) {
  const foam = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ color: '#f4f3ee', emissive: '#66645e', roughness: .9, transparent: true, opacity: .8, depthWrite: false }), 220)
  const drops = new T.InstancedMesh(new T.SphereGeometry(1, 6, 4), new T.MeshStandardMaterial({ color: '#cfe0e6', emissive: '#4a5a60', roughness: .15, transparent: true, opacity: .85 }), 40)
  foam.frustumCulled = drops.frustumCulled = false
  // Rewritten every frame, so the batcher must leave them alone.
  foam.userData.live = drops.userData.live = true
  const at = new T.Matrix4(), place = new T.Vector3(), size = new T.Vector3(), none = new T.Quaternion()
  const falling = Array.from({ length: drops.count }, () => ({ start: new T.Vector3(), born: -Infinity, cycle: -1 }))
  // suds and drip: how much of each, 0 to 1. a and b: the hands.
  function run(time: number, a: T.Vector3, b: T.Vector3, suds: number, drip: number, surface: number) {
    for (let i = 0; i < foam.count; i++) {
      // Each bubble swells and bursts in its own time.
      const life = (time * (.5 + .4 * (i % 5) / 5) + i * .618) % 1, spread = .03 + .07 * ((i * .37) % 1)
      place.copy(a).lerp(b, (i * .754) % 1)
      place.x += spread * Math.cos(i * 2.4)
      place.z += spread * Math.sin(i * 2.4)
      place.y = surface + .005 * ((i * .29) % 1)
      // Mostly fine froth, with a few larger bubbles riding on it.
      const r = (.0065 + .012 * ((i * .53) % 1) ** 3) * suds * Math.sin(Math.PI * life)
      foam.setMatrixAt(i, at.compose(place, none, size.set(r, r * .65, r)))
    }
    let count = 0
    for (let i = 0; i < falling.length; i++) {
      // Once detached, a drop falls from its release point even as the hands flick upwards.
      const drop = falling[i], cycle = Math.floor(time * 2.1 + i * .618)
      if (cycle !== drop.cycle) {
        drop.cycle = cycle
        drop.born = i < falling.length * drip ? time : -Infinity
        cloth.underside(.1 + .8 * ((i * .754) % 1), drop.start)
      }
      const age = time - drop.born
      if (age < 0 || age > .45) continue
      place.copy(drop.start)
      place.y -= 4.9 * age * age
      if (place.y <= surface) continue
      const r = .0014 + .0012 * ((i * .37) % 1)
      drops.setMatrixAt(count++, at.compose(place, none, size.set(r, r * (1 + 7 * age), r)))
    }
    drops.count = count
    foam.instanceMatrix.needsUpdate = drops.instanceMatrix.needsUpdate = true
  }
  return { foam, drops, run }
}

function stool() {
  const g = new T.Group(), wood = new T.MeshStandardMaterial({ color: '#6b4128', roughness: .8 })
  const seat = new T.Mesh(new T.CylinderGeometry(.14, .13, .035, 20), wood)
  seat.position.y = .245
  g.add(seat)
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const leg = new T.Mesh(new T.CylinderGeometry(.014, .018, .24, 8), wood)
    leg.position.set(x * .085, .12, z * .085)
    leg.rotation.set(-z * .12, 0, x * .12)
    g.add(leg)
  }
  g.position.set(0, 0, .11)
  return g
}

// A mug of tea on an upturned crate beside the stool, for the rest between loads.
function tea() {
  const crate = new T.Mesh(new T.BoxGeometry(.2, .3, .2), new T.MeshStandardMaterial({ color: '#8a6238', roughness: .9 }))
  crate.position.set(.335, .15, -.13)
  return { crate, mug: mug(), place: new T.Vector3(.318, .347, -.136) }
}

export function washerWoman() {
  const self = person('mum', { top: '#3f6f9f', bottom: '#35363d', face: 'alley-washer' })
  const group = new T.Group()
  group.add(self.model)
  // The stool and cloth share her space.
  const cloth = garment()
  const splash = water(cloth)
  const cup = tea()
  self.model.add(cloth.mesh, stool(), splash.foam, splash.drops, cup.crate, cup.mug)
  // The fingers: round a bunch of wet cloth, round the wrung roll, pinching its corners, round the mug.
  const play = fingerPlay(self)
  const open: HandShape = { ...mixShapes(HAND_SHAPES.flat, HAND_SHAPES.rest, .4), thumb: [.5, .35, .05, .1], spread: .08 }
  const gaping: HandShape = { ...HAND_SHAPES.flat, index: [.1, .2, .1], middle: [.1, .2, .1], ring: [.12, .22, .1], little: [.14, .24, .1], thumb: [.3, .6, 0, 0], spread: .05 }
  const stretched: HandShape = { index: [-.12, -.04, 0], middle: [-.1, -.02, 0], ring: [-.06, 0, 0], little: [-.04, .03, 0], thumb: [0, .45, -.08, -.1], spread: .24 }
  // Where each thing's middle lies in the hand joint's own space.
  const inPalm = (side: Side, out: number) => holdOf(side).addScaledVector(palmOf(side), out)
  const round = (side: Side, out: number, radius: number, skin = 0) => {
    const at = inPalm('R', out), along = self.curl.R.clone().multiplyScalar(.09)
    const shape = self.wrap('R', rod(at.clone().sub(along), at.clone().add(along), radius + skin), { from: { ...HAND_SHAPES.flat, thumb: [.7, .3, 0, 0] } })
    return { at: mirrored(at.clone(), side), shape }
  }
  const sides = ['L', 'R'] as const
  const held3 = Object.fromEntries(sides.map(side => [side, { bunch: round(side, .006, .014), roll: round(side, .012, .027), pinch: pinchOf(self, side) }])) as
    Record<Side, { bunch: ReturnType<typeof round>, roll: ReturnType<typeof round>, pinch: ReturnType<typeof pinchOf> }>
  const cupped = round('R', .046, .042, .005)
  const lips = lipsOf(self), upright = new T.Quaternion(), tilt = new T.Quaternion(), turned = new T.Vector3(), along = new T.Vector3(1, 0, 0)
  const facing = new T.Quaternion()
  const half = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI)
  const grasp = { flare: .9, w: 0, at: new T.Vector3(), fingers: new T.Vector3(), palm: new T.Vector3(), curl: 0 }
  // The right hand's own knuckle line and palm, for turning it to a thing.
  const knuckle = self.curl.R.clone().normalize(), flat = palmOf('R').projectOnPlane(knuckle).normalize()
  const palmFrame = new T.Matrix4().makeBasis(flat, knuckle, flat.clone().cross(knuckle)).transpose()
  const wrist = new T.Matrix4(), want = new T.Vector3(), face = new T.Vector3()
  const lastA = new T.Vector3(-.1, .5, -.4), lastB = new T.Vector3(.1, .5, -.4), seat = new T.Vector3()
  let pinching = 0, wringing = 0
  const clip = player(self, motion as Clip, plan)
  const holds = (beat: { pose: string, name: string }) => ['scrub', 'dunk', 'wring', 'shake', 'tap', 'rinse'].includes(beat.pose) || beat.name === 'pick' ||
    // Held on the way from the basin up to the tap and back down.
    beat === motion.beats[motion.beats.findIndex(x => x.name === 'pick') + 1] || beat === motion.beats[motion.beats.findIndex(x => x.name === 'rinse') + 1]
  const part = new T.Vector3()
  const a = new T.Vector3(), b = new T.Vector3(), eye = new T.Vector3(), basin = new T.Vector3(0, .36, -.5)
  let attention = 0, lather = 0

  function update(time: number, dt: number, watcher: T.Vector3) {
    self.model.updateMatrixWorld(true)
    self.model.worldToLocal(eye.copy(watcher))
    const near = Math.hypot(eye.x, eye.z) < 2.4 && eye.z < .5
    attention = T.MathUtils.damp(attention, near ? 1 : 0, 3, dt)
    const now = clip.apply(time, (now, left, right) => {
      // How fully this step's work is under way.
      const work = ease((now.t - now.travel * .7) / .5) * ease((now.travel + now.hold - now.t) / .4)
      const t = now.t, { bones } = self
      const rock = (angle: number) => {
        bones.torso.rotateX(angle)
        self.model.updateMatrixWorld(true)
      }
      // Rest a hand on a part of herself, wherever the body has got to.
      const on = (hand: T.Vector3, bone: T.Object3D, x: number, y: number, z: number, weight: number) =>
        hand.lerp(self.model.worldToLocal(bone.localToWorld(part.set(x, y, z))), weight)
      const settled = ease((t - now.travel * .5) / .6) * ease((now.travel + now.hold - t + .3) / .5)
      if (now.pose === 'scrub') {
        // Knead with each hand in turn, the back going with it, and pause now and then to look.
        const busy = work * (.25 + .75 * ease(Math.sin(t * 1.3) * 2 + 1.2)) * (.85 + .15 * Math.sin(t * .9 + 1))
        const at = stroke(t)
        left.z += .075 * Math.sin(at) * busy
        right.z -= .075 * Math.sin(at) * busy
        left.x += .022 * Math.cos(at) * busy
        right.x += .022 * Math.cos(at) * busy
        left.y += .025 * Math.max(0, Math.cos(at)) * busy
        right.y += .025 * Math.max(0, -Math.cos(at)) * busy
        rock(.05 * Math.sin(at - .6) * busy)
      }
      if (now.pose === 'dunk') {
        const dip = .06 * Math.sin(t * 5) * work
        left.y += dip
        right.y += dip
        rock(.04 * Math.sin(t * 5) * work)
      }
      if (now.pose === 'wring') {
        // Twist, ease off, twist again.
        const squeeze = twisting(t) * work
        left.y += .035 * squeeze
        right.y -= .035 * squeeze
        left.z += .025 * Math.cos(t * 3.2) * work
        right.z -= .025 * Math.cos(t * 3.2) * work
        rock(.035 * squeeze)
      }
      if (now.pose === 'shake') {
        // Two sharp flicks, then hold it up to see.
        const flap = .09 * Math.sin(t * 13) * work * ease((now.travel + 1 - t) / .3)
        left.y += flap
        right.y += flap
      }
      if (now.pose === 'brow') {
        // The back of the wrist across the forehead.
        const sweep = ease((t - now.travel) / 1.1)
        on(right, bones.head, .09 - .15 * sweep, .1, -.13, settled)
      }
      if (now.pose === 'rest' || now.pose === 'look') {
        on(left, bones.kneeL, 0, .045, -.03, settled)
        on(right, bones.kneeR, 0, .045, -.03, settled)
      }
      if (now.pose === 'rest') {
        // They lean down and across to the mug, head staying level.
        const d = drinking(t), lean = d.reach * (1 - d.lift)
        bones.torso.rotateZ(-.13 * lean)
        bones.torso.rotateX(-.1 * lean)
        bones.neck.rotateZ(.07 * lean)
        bones.head.rotateX(.22 * d.tip)
        self.model.updateMatrixWorld(true)
      }
      if (now.pose === 'push') {
        if (holds(motion.beats[now.index])) {
          // Carrying the washing: hands together, so it hangs in a bunch between them.
          const near = ease(t / .6)
          left.x += (-.08 - left.x) * near
          right.x += (.08 - right.x) * near
        } else {
          on(left, bones.kneeL, 0, .045, -.02, ease(t / .5))
          on(right, bones.kneeR, 0, .045, -.02, ease(t / .5))
        }
      }
      if (now.pose === 'rinse') {
        // Swill it from side to side and up through the water, wring it, swill it again.
        const squeeze = squeezed(t - now.travel), loose = work * (1 - squeeze)
        const swill = Math.sin(t * 5) * loose, dip = Math.sin(t * 2.6) * loose
        left.x += .065 * swill
        right.x += .065 * swill
        left.y += .09 * dip
        right.y += .09 * dip
        // The fists close up and turn against each other.
        const twist = Math.sin(t * 7) * squeeze
        left.x += .035 * squeeze
        right.x -= .035 * squeeze
        left.y += .05 * twist
        right.y -= .05 * twist
        left.z += .03 * Math.cos(t * 7) * squeeze
        right.z -= .03 * Math.cos(t * 7) * squeeze
        rock(.06 * dip + .09 * squeeze)
      }
    }, now => {
      const t = now.t, work = ease((t - now.travel * .7) / .5) * ease((now.travel + now.hold - t) / .4)
      const last = motion.beats[(now.index + motion.beats.length - 1) % motion.beats.length].pose
      // Resting and looking up, the palms turn down over the knees.
      const knees = (pose: string) => +(pose === 'look' || pose === 'rest')
      const draped = T.MathUtils.lerp(knees(last), knees(now.pose), ease(t / Math.max(.3, now.travel)))
      for (const side of ['L', 'R'] as const) {
        const sign = side === 'L' ? 1 : -1
        // The wrists work with the strokes: flexing over the scrubbing, turning against each other to wring.
        const flex = now.pose === 'scrub' ? .25 * sign * Math.sin(stroke(t) - .7) * work
          : now.pose === 'wring' ? .4 * sign * twisting(t) * work
            : now.pose === 'rinse' ? .35 * sign * Math.sin(t * 7) * squeezed(t - now.travel) : 0
        if (flex) {
          self.bones[`hand${side}`].getWorldQuaternion(upright)
          upright.premultiply(tilt.setFromAxisAngle(part.copy(along).applyQuaternion(self.model.getWorldQuaternion(facing)), flex))
          turnWrist(self, side, upright)
        }
        // The mug hand is placed after this, and takes over.
        if (draped > .001) turnWrist(self, side, turnIn(self.model, side, [.3 * sign, -.5, -.8], [.05 * sign, -.8, .55], upright), draped)
      }
    })
    const t = now.t
    // The mug: her hand comes to it from her side, fingers round the front and thumb behind, and takes the rim
    // to her lips before setting it back where it stood.
    const sip = now.pose === 'rest' ? drinking(t) : null
    cup.mug.position.copy(cup.place)
    cup.mug.quaternion.copy(half)
    if (sip && sip.reach > 0) {
      self.model.updateMatrixWorld(true)
      tilt.setFromAxisAngle(along, .95 * sip.tip)
      // Its rim's near edge to her lips.
      self.model.worldToLocal(self.bones.head.localToWorld(turned.copy(lips)))
      turned.sub(part.set(0, .046, .044).applyQuaternion(tilt))
      seat.copy(cup.place).lerp(turned, sip.lift)
      // The wrist is turned so the knuckles run up the mug's side and the palm faces it from her right.
      want.set(0, 1, 0).applyQuaternion(tilt)
      face.set(-.8, 0, .6).applyQuaternion(tilt).projectOnPlane(want).normalize()
      wrist.makeBasis(face, want, part.crossVectors(face, want))
      upright.setFromRotationMatrix(wrist.multiply(palmFrame))
      grasp.fingers.set(0, -1, 0).applyQuaternion(upright)
      grasp.palm.copy(palmOf('R')).applyQuaternion(upright)
      // It goes over to the mug's far side, comes down open clear of the rim, and only then closes on the wall.
      const off = 1 - ease((sip.reach - .8) / .2)
      grasp.at.copy(cupped.at).sub(holdOf('R')).applyQuaternion(upright).negate().add(seat).addScaledVector(face, -.07 * off)
      gripAt(self.bones, 'R', self.model, turned)
      grasp.at.lerpVectors(turned, part.copy(grasp.at), ease(sip.reach / .8))
      grasp.at.y += .14 * Math.sin(Math.PI * Math.min(1, sip.reach / .82)) ** .6
      grasp.w = ease(sip.reach / .45)
      grasp.flare = .9 - .35 * sip.lift
      lay(self.bones, 'R', grasp, self.model)
      if (sip.held) {
        // Held, it goes where the hand really is.
        const hand = self.bones.handR
        hand.updateWorldMatrix(true, false)
        self.model.worldToLocal(hand.localToWorld(part.copy(cupped.at)))
        hand.getWorldQuaternion(upright).premultiply(self.model.getWorldQuaternion(tilt).invert())
        cup.mug.position.copy(part)
        cup.mug.quaternion.setFromUnitVectors(want.copy(self.curl.R).applyQuaternion(upright).normalize(), face.set(0, 1, 0))
          .invert().multiply(half)
        // It leaves the crate and settles on it again without a jump.
        const off = 1 - ease((t - .95) / .2) * ease((3.72 - t) / .2)
        cup.mug.position.lerp(cup.place, off)
        cup.mug.quaternion.slerp(half, off)
      }
    }
    // The cloth is in her hands from the step that lifts it from the basin until the step that leaves it there.
    const before = motion.beats[(now.index + motion.beats.length - 1) % motion.beats.length]
    const holding = holds(motion.beats[now.index]), had = holds(before)
    // She takes it once her hands are down, and it falls when they let go.
    const held = holding ? had ? 1 : ease((t - now.travel * .9) / .25) : had ? 1 - ease(t / .35) : 0
    const up = held === 1 ? ease((t - now.travel * .5) / .5) : 0
    const rolled = now.pose === 'wring' ? Math.max(up, had && before.pose === 'wring' ? 1 : 0)
      : now.pose === 'rinse' ? squeezed(t - now.travel) : 0
    // Fingers first, since the cloth goes where they are. Corners are pinched to flick it open, carry it and hang
    // it under the tap; a bunch of it is kneaded in each fist in the basin; the roll is gripped to wring it.
    const corners = now.pose === 'shake' || now.pose === 'push' || now.pose === 'tap' || now.pose === 'stand'
    pinching = dt < .4 ? T.MathUtils.damp(pinching, corners ? 1 : 0, 8, dt) : +corners
    wringing = dt < .4 ? T.MathUtils.damp(wringing, rolled, 8, dt) : rolled
    self.model.updateMatrixWorld(true)
    if (wringing > .02) {
      // Each wrist turns so the roll lies across its palm.
      self.bones.handR.getWorldPosition(a).sub(self.bones.handL.getWorldPosition(b)).normalize()
      for (const side of sides) {
        const hand = self.bones[`hand${side}`]
        tilt.copy(hand.quaternion)
        self.grip(side, a, part)
        hand.quaternion.slerpQuaternions(tilt, upright.copy(hand.quaternion), .7 * wringing)
      }
    }
    for (const side of sides) {
      const hold = held3[side], phase = side === 'L' ? 0 : Math.PI, hand = self.bones[`hand${side}`]
      let shape: HandShape
      if (holding || had && held > 0) {
        // Kneading and swilling: the fingers clutch and ease in turn with the stroke.
        const busy = now.pose === 'scrub' ? 1 : now.pose === 'dunk' || now.pose === 'rinse' ? .6 : 0
        const clutch = knead(hold.bunch.shape, open, (now.pose === 'scrub' ? stroke(t) : t * 7) + phase, busy)
        shape = mixShapes(mixShapes(clutch, hold.pinch.shape, pinching), hold.roll.shape, wringing)
        shape = mixShapes(open, shape, held)
      } else if (now.pose === 'stretch') {
        shape = mixShapes(idle(time, side), stretched, ease(t / now.travel) * ease((now.travel + now.hold - t) / .5))
      } else if (now.pose === 'rest' || now.pose === 'look') {
        // Draped over the knee.
        shape = idle(time, side, .72)
      } else shape = idle(time, side)
      // About to pick the washing up: the hands open for it on the way down.
      if (holding && !had && held === 0) shape = mixShapes(idle(time, side), open, ease(t / .4))
      if (side === 'R' && sip && sip.reach > 0) {
        // Open round the mug as the hand arrives, closed on it just before it lifts, open again as it leaves.
        const closed = ease((t - .72) / .25) * ease((3.95 - t) / .25)
        shape = mixShapes(mixShapes(shape, gaping, ease(sip.reach * 2.2)), cupped.shape, closed)
      }
      play(side, shape, dt)
      if (!holding && !had && !(side === 'R' && sip && sip.reach > .1)) hand.rotateX(.06 * Math.sin(time * .9 + phase))
      hand.updateWorldMatrix(false, true)
      // Where the cloth is in this hand.
      part.copy(hold.bunch.at).lerp(hold.pinch.at, pinching).lerp(hold.roll.at, wringing)
      self.model.worldToLocal(hand.localToWorld(part))
      ;(side === 'L' ? a : b).copy(part)
    }
    if (holding && held === 1) lastA.copy(a), lastB.copy(b)
    // Falls from where the hands let it go.
    if (!holding && had) a.copy(lastA), b.copy(lastB)
    a.lerp(part.set(basin.x - .1, basin.y, basin.z + .03), 1 - held)
    b.lerp(part.set(basin.x + .1, basin.y, basin.z - .03), 1 - held)
    // The wrung roll's ends stick out past the fists.
    if (wringing > 0) {
      part.subVectors(b, a).setLength(.035 * wringing * held)
      a.sub(part)
      b.add(part)
    }
    const carried = now.pose === 'push' && holding ? held : 0
    const hanging = now.pose === 'shake' ? .55 * up : now.pose === 'rinse' || now.pose === 'tap' ? .2 * held : .2 * carried
    cloth.shape(a, b, held === 1 ? now.pose === 'shake' ? .03 + .03 * Math.sin(t * 13) : .05 : .02, .24, hanging,
      wringing, 1.3 + .7 * twisting(t), now.pose === 'shake' ? t * 13 : now.pose === 'rinse' ? t * 4 : 0,
      held < .9 || now.pose === 'scrub' || now.pose === 'dunk' ? basin.y - .012 : .05, held, dt)
    // Foam builds as they scrub and lasts a little; water streams off whatever is lifted out or squeezed.
    const working = ease((t - now.travel * .7) / .5) * ease((now.travel + now.hold - t) / .4)
    lather = T.MathUtils.damp(lather, now.pose === 'scrub' ? 1 : now.pose === 'dunk' ? .6 : 0, now.pose === 'scrub' ? 2.5 : .7, dt)
    const drip = now.pose === 'wring' || now.pose === 'shake' ? working : now.pose === 'rinse' ? .3 * working + .7 * squeezed(t - now.travel) : now.pose === 'tap' ? .5 * held : 0
    splash.run(time, a, b, lather, drip, basin.y - .005)
    // Somebody stopping by: lift the head to them and smile, hands still busy.
    lookAt(self, watcher, attention)
    // A smile at the look up the street and at a visitor; effort while wringing.
    self.update(time, dt, Math.max(attention * .6, now.pose === 'look' ? .55 * ease(t / now.travel) : 0))
  }
  return { model: group, person: self, update }
}
