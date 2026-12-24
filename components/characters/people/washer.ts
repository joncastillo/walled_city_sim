// The woman washing at the South Street standpipe: squats on a low stool to scrub and wring, rises to stretch
// and rinse under the tap, and looks up at whoever stops. The body comes from washer-motion.json
// (tools-project/motion/gestures.py); the strokes, the cloth and the greeting are laid over it here.
import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { person } from '.'
import { lookAt, player, type Clip } from './clip'
import { drinking, mug } from './mug'
import motion from './washer-motion.json'
import plan from './washer-plan.json'

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }
// Half way through the rinse the cloth is squeezed out under the tap, then let open again. held: seconds in place.
const squeezed = (held: number) => ease((held - 1) / .9) * ease((3.5 - held) / .9)

// A wet garment hanging between two points, twisted as it is wrung.
function garment() {
  const along = 18, round = 10
  const geometry = new T.PlaneGeometry(1, 1, along, round)
  // A wash towel with red bands near its ends, so its folds and twists can be followed.
  const towel = canvasMap(128, 64, c => {
    c.fillStyle = '#d2ccbc'
    c.fillRect(0, 0, 128, 64)
    c.fillStyle = '#a8382c'
    for (const x of [12, 108]) c.fillRect(x, 0, 8, 64), c.fillRect(x + (x < 64 ? 11 : -6), 0, 3, 64)
    c.fillStyle = '#b4ad9b'
    for (let y = 3; y < 64; y += 9) c.fillRect(0, y, 128, 2)
  })
  const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ map: towel, emissive: '#2a2721', roughness: .8, side: T.DoubleSide }))
  mesh.frustumCulled = false
  // Rewritten every frame, so the batcher must leave it alone.
  geometry.userData.live = true
  const at = geometry.getAttribute('position') as T.BufferAttribute
  // The points run across the width first, so the pattern's coordinates are laid out to match.
  const uv = geometry.getAttribute('uv')
  for (let i = 0; i <= along; i++) for (let j = 0; j <= round; j++) uv.setXY(i * (round + 1) + j, i / along, j / round)
  const span = new T.Vector3(), side = new T.Vector3(), up = new T.Vector3(0, 1, 0), p = new T.Vector3()
  // sag: metres the middle hangs. wide: its width lying flat. drop: how far it hangs below the hands.
  // roll: 0 is a sheet, 1 a wrung roll with twist turns along it.
  // The loose part follows the hands a moment late.
  const late = new T.Vector3(), trail = new T.Vector3()
  function shape(a: T.Vector3, b: T.Vector3, sag: number, wide: number, drop: number, roll: number, twist: number, ripple: number, floor: number, dt: number) {
    p.addVectors(a, b).multiplyScalar(.5)
    if (late.distanceTo(p) > .4) late.copy(p)
    late.lerp(p, 1 - Math.exp(-11 * dt))
    trail.subVectors(late, p).clampLength(0, .09)
    span.copy(b).sub(a)
    side.crossVectors(span, up).normalize()
    for (let i = 0; i <= along; i++) {
      const u = i / along, hang = Math.sin(Math.PI * u)
      for (let j = 0; j <= round; j++) {
        const v = j / round - .5, around = 2 * Math.PI * (j / round + twist * u)
        p.copy(a).addScaledVector(span, u)
        p.y -= sag * hang
        // A sheet: folds across it, its lower part hanging from the two pinched corners.
        const fold = Math.sin(19 * u + 4 * v + ripple) * .014
        p.addScaledVector(side, ((1 - roll) * (v * wide * (1 - drop * 2) + fold * (1 + 2 * drop))))
        p.y -= (1 - roll) * (v + .5) * drop * (.75 + .25 * hang + .06 * Math.sin(13 * u + ripple))
        // A roll: thick in the middle, ridged by the twist.
        const radius = roll * (.026 + .016 * hang) * (1 + .22 * Math.sin(3 * around))
        p.addScaledVector(side, radius * Math.cos(around))
        p.y += radius * Math.sin(around)
        // The hanging part falls in pleats and swings behind.
        const low = (1 - roll) * (v + .5)
        p.addScaledVector(side, low * drop * .13 * Math.sin(16 * u + .25 * ripple))
        // A flick runs down the loose cloth, wider the further from the hands; its hem hangs unevenly and narrower.
        p.addScaledVector(side, low * low * drop * .11 * Math.sin(7 * v - ripple + 2.5 * u))
        p.addScaledVector(span, low * drop * .22 * (.5 - u))
        p.y -= low * drop * .07 * Math.sin(8 * u + .6) * Math.sin(3.1 * u)
        p.addScaledVector(trail, low * (.6 + 1.4 * drop) + .5 * hang * (1 - roll))
        // What would go below the water bunches on it.
        if (p.y < floor) p.y = floor + .004 * Math.sin(29 * u + 11 * v)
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
  return { mesh, shape }
}

// Foam worked up round the hands and water running off the washing, so each job can be told from across the street.
function water() {
  const foam = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ color: '#f4f3ee', emissive: '#66645e', roughness: .9, transparent: true, opacity: .8, depthWrite: false }), 220)
  const drops = new T.InstancedMesh(new T.SphereGeometry(1, 6, 4), new T.MeshStandardMaterial({ color: '#cfe0e6', emissive: '#4a5a60', roughness: .15, transparent: true, opacity: .85 }), 40)
  foam.frustumCulled = drops.frustumCulled = false
  // Rewritten every frame, so the batcher must leave them alone.
  foam.userData.live = drops.userData.live = true
  const at = new T.Matrix4(), place = new T.Vector3(), size = new T.Vector3(), none = new T.Quaternion()
  // suds and drip: how much of each, 0 to 1. a and b: the hands.
  function run(time: number, a: T.Vector3, b: T.Vector3, suds: number, drip: number, surface: number) {
    for (let i = 0; i < foam.count; i++) {
      // Each bubble swells and bursts in its own time.
      const life = (time * (.5 + .4 * (i % 5) / 5) + i * .618) % 1, spread = .03 + .07 * ((i * .37) % 1)
      place.copy(a).lerp(b, (i * .754) % 1)
      place.x += spread * Math.cos(i * 2.4)
      place.z += spread * Math.sin(i * 2.4)
      place.y = Math.max(surface, place.y - .045 + .03 * ((i * .29) % 1))
      // Mostly fine froth, with a few larger bubbles riding on it.
      const r = (.0065 + .012 * ((i * .53) % 1) ** 3) * suds * Math.sin(Math.PI * life)
      foam.setMatrixAt(i, at.compose(place, none, size.set(r, r * .65, r)))
    }
    for (let i = 0; i < drops.count; i++) {
      const life = (time * 2.1 + i * .618) % 1
      place.copy(a).lerp(b, .1 + .8 * ((i * .754) % 1))
      place.x += .025 * Math.cos(i * 2.4) * (1 + life)
      place.z += .025 * Math.sin(i * 2.4) * (1 + life)
      place.y -= .03 + .55 * life * life
      const on = i < drops.count * drip && place.y > surface - .03
      drops.setMatrixAt(i, at.compose(place, none, size.set(.0045, .013, .0045).multiplyScalar(on ? 1 : 0)))
    }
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
  crate.position.set(.4, .15, -.08)
  return { crate, mug: mug(), place: new T.Vector3(.4, .347, -.08) }
}

export function washerWoman() {
  const self = person('mum', { top: '#3f6f9f', bottom: '#35363d' })
  const group = new T.Group()
  group.add(self.model)
  // The stool and cloth share her space.
  const cloth = garment()
  const splash = water()
  const cup = tea()
  self.model.add(cloth.mesh, stool(), splash.foam, splash.drops, cup.crate, cup.mug)
  const elbow = new T.Vector3(), mouth = new T.Vector3()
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
        const busy = work * (.25 + .75 * ease(Math.sin(t * 1.3) * 2 + 1.2))
        left.z += .085 * Math.sin(t * 7) * busy
        right.z -= .085 * Math.sin(t * 7) * busy
        left.y += .025 * Math.abs(Math.cos(t * 7)) * busy
        right.y += .025 * Math.abs(Math.sin(t * 7)) * busy
        rock(.06 * Math.sin(t * 7) * busy)
      }
      if (now.pose === 'dunk') {
        const dip = .06 * Math.sin(t * 5) * work
        left.y += dip
        right.y += dip
        rock(.04 * Math.sin(t * 5) * work)
      }
      if (now.pose === 'wring') {
        // Twist, ease off, twist again.
        const squeeze = Math.sin(t * 3.4) * work
        left.y += .035 * squeeze
        right.y -= .035 * squeeze
        left.z += .025 * Math.cos(t * 3.4) * work
        right.z -= .025 * Math.cos(t * 3.4) * work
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
        const d = drinking(t)
        // The wrist stays a little behind and outside what the fingers hold.
        right.lerp(part.set(cup.place.x + .02, cup.place.y + .03, cup.place.z + .075), d.reach)
        on(right, bones.head, .055, .022, -.152, d.lift)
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
      a.copy(left)
      b.copy(right)
    })
    const t = now.t
    const sip = now.pose === 'rest' ? drinking(t) : null
    cup.mug.position.copy(cup.place)
    cup.mug.rotation.set(0, 0, 0)
    if (sip?.held) {
      self.model.updateMatrixWorld(true)
      self.model.worldToLocal(self.bones.handR.getWorldPosition(mouth))
      self.model.worldToLocal(self.bones.elbowR.getWorldPosition(elbow))
      mouth.addScaledVector(elbow.subVectors(mouth, elbow).normalize(), .075)
      cup.mug.position.copy(mouth)
      cup.mug.rotation.x = 1.0 * sip.tip
      // Raised, it sits in from the palm so the fingers lie beside it.
      cup.mug.position.x -= .048 * sip.lift
    }
    // The cloth is in her hands from the step that lifts it from the basin until the step that leaves it there.
    const before = motion.beats[(now.index + motion.beats.length - 1) % motion.beats.length]
    const holding = holds(motion.beats[now.index]), had = holds(before)
    // She takes it once her hands are down, and it falls when they let go.
    const held = holding ? had ? 1 : ease((t - now.travel * .9) / .25) : had ? 1 - ease(t / .35) : 0
    if (!holding && had) {
      // Fall from where the hands were.
      const row = motion.frames[Math.round(before.start * motion.fps + (before.travel + before.hold) * motion.fps) % motion.frames.length]
      a.set(row[11], row[12], row[13])
      b.set(row[14], row[15], row[16])
    }
    a.lerp(part.set(basin.x - .1, basin.y, basin.z + .03), 1 - held)
    b.lerp(part.set(basin.x + .1, basin.y, basin.z - .03), 1 - held)
    const up = held === 1 ? ease((t - now.travel * .5) / .5) : 0
    const rolled = now.pose === 'wring' ? Math.max(up, had && before.pose === 'wring' ? 1 : 0)
      : now.pose === 'rinse' ? squeezed(t - now.travel) : 0
    const carried = now.pose === 'push' && holding ? held : 0
    const hanging = now.pose === 'shake' ? .55 * up : now.pose === 'rinse' || now.pose === 'tap' ? .2 * held : .2 * carried
    cloth.shape(a, b, held === 1 ? now.pose === 'shake' ? .03 + .03 * Math.sin(t * 13) : .05 : .02, .24, hanging,
      rolled, 1.3 + .7 * Math.sin(t * 3.4), now.pose === 'shake' ? t * 13 : now.pose === 'rinse' ? t * 4 : 0,
      held < .9 || now.pose === 'scrub' || now.pose === 'dunk' ? basin.y - .012 : .05, dt)
    // Foam builds as they scrub and lasts a little; water streams off whatever is lifted out or squeezed.
    const working = ease((t - now.travel * .7) / .5) * ease((now.travel + now.hold - t) / .4)
    lather = T.MathUtils.damp(lather, now.pose === 'scrub' ? 1 : now.pose === 'dunk' ? .6 : 0, now.pose === 'scrub' ? 2.5 : .7, dt)
    const drip = now.pose === 'wring' || now.pose === 'shake' ? working : now.pose === 'rinse' ? .3 * working + .7 * squeezed(t - now.travel) : now.pose === 'tap' ? .5 * held : 0
    splash.run(time, a, b, lather, drip, basin.y - .005)
    // Fingers close on the cloth, and open to rest.
    self.close('L', .25 + .7 * held)
    self.close('R', Math.max(.25 + .7 * held, sip ? .75 * sip.reach : 0))
    // Somebody stopping by: lift the head to them and smile, hands still busy.
    lookAt(self, watcher, attention)
    // A smile at the look up the street and at a visitor; effort while wringing.
    self.update(time, dt, Math.max(attention * .6, now.pose === 'look' ? .55 * ease(t / now.travel) : 0))
  }
  return { model: group, person: self, update }
}
