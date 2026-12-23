// The woman washing at the South Street standpipe: squats on a low stool to scrub and wring, rises to stretch
// and rinse under the tap, and looks up at whoever stops. The body comes from washer-motion.json
// (tools-project/motion/gestures.py); the strokes, the cloth and the greeting are laid over it here.
import * as T from 'three'
import { person } from '.'
import { player, type Clip } from './clip'
import motion from './washer-motion.json'

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }

// A wet garment hanging between two points, twisted as it is wrung.
function garment() {
  const along = 16, round = 6
  const geometry = new T.PlaneGeometry(1, 1, along, round)
  const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ color: '#c9c3b4', roughness: .65, side: T.DoubleSide }))
  mesh.frustumCulled = false
  // Rewritten every frame, so the batcher must leave it alone.
  geometry.userData.live = true
  const at = geometry.getAttribute('position') as T.BufferAttribute
  const span = new T.Vector3(), side = new T.Vector3(), up = new T.Vector3(0, 1, 0), p = new T.Vector3()
  // sag: metres the middle hangs; wide: its width; twist: turns along its length.
  function shape(a: T.Vector3, b: T.Vector3, sag: number, wide: number, twist: number, floor: number) {
    span.copy(b).sub(a)
    side.crossVectors(span, up).normalize()
    for (let i = 0; i <= along; i++) {
      const u = i / along, hang = Math.sin(Math.PI * u)
      for (let j = 0; j <= round; j++) {
        const v = j / round - .5, turn = twist * Math.PI * 2 * u
        const width = wide * (.45 + .55 * hang) * (twist ? .5 : 1)
        p.copy(a).addScaledVector(span, u)
        p.y -= sag * hang
        p.addScaledVector(side, v * width * Math.cos(turn))
        p.y += v * width * Math.sin(turn) - (twist ? 0 : Math.abs(v) * .03)
        p.y += .006 * Math.sin(17 * u + 5 * v)
        // What would go below the water bunches on it.
        if (p.y < floor) p.y = floor + .004 * Math.sin(29 * u + 11 * v)
        at.setXYZ(i * (round + 1) + j, p.x, p.y, p.z)
      }
    }
    // PlaneGeometry numbers its rows first.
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

export function washerWoman() {
  const self = person('mum', { top: '#3f6f9f', bottom: '#35363d' })
  const group = new T.Group()
  group.add(self.model)
  // The stool and cloth share her space.
  const cloth = garment()
  self.model.add(cloth.mesh, stool())
  const clip = player(self, motion as Clip)
  const a = new T.Vector3(), b = new T.Vector3(), eye = new T.Vector3(), basin = new T.Vector3(0, .36, -.5)
  let attention = 0

  function update(time: number, dt: number, watcher: T.Vector3) {
    self.model.updateMatrixWorld(true)
    self.model.worldToLocal(eye.copy(watcher))
    const near = Math.hypot(eye.x, eye.z) < 2.4 && eye.z < .5
    attention = T.MathUtils.damp(attention, near ? 1 : 0, 3, dt)
    let held = 0, sag = 0, wide = .22, twist = 0, wet = 0
    const now = clip.apply(time, (now, left, right) => {
      // How fully this step's work is under way.
      const work = ease((now.t - now.travel * .7) / .5) * ease((now.travel + now.hold - now.t) / .4)
      const t = now.t
      if (now.pose === 'scrub') {
        // Knead with each hand in turn, leaning into the push.
        left.z += .075 * Math.sin(t * 7) * work
        right.z -= .075 * Math.sin(t * 7) * work
        left.y += .018 * Math.abs(Math.cos(t * 7)) * work
        right.y += .018 * Math.abs(Math.sin(t * 7)) * work
      }
      if (now.pose === 'dunk') {
        const dip = .06 * Math.sin(t * 5) * work
        left.y += dip
        right.y += dip
      }
      if (now.pose === 'wring') {
        // Twist, ease off, twist again.
        const squeeze = Math.sin(t * 3.4) * work
        left.y += .03 * squeeze
        right.y -= .03 * squeeze
        left.z += .02 * Math.cos(t * 3.4) * work
        right.z -= .02 * Math.cos(t * 3.4) * work
      }
      if (now.pose === 'shake') {
        const flap = .075 * Math.sin(t * 11) * work
        left.y += flap
        right.y += flap
      }
      if (now.pose === 'brow') right.x += .085 * Math.sin((t - now.travel) * 3.2) * work
      if (now.pose === 'rinse') {
        const swill = Math.sin(t * 4.5) * work
        left.x += .04 * swill
        right.x += .04 * swill
        left.y += .025 * Math.cos(t * 4.5) * work
      }
      a.copy(left)
      b.copy(right)
    })
    const t = now.t, going = ease(t / now.travel)
    // What the cloth does: in her hands for the washing, left in the basin otherwise.
    const washing = ['scrub', 'dunk', 'wring', 'shake', 'tap', 'rinse'].includes(now.pose)
    held = washing ? 1 : 0
    const before = motion.beats[(motion.beats.findIndex(x => Math.abs(x.start - (time % clip.duration - t + clip.duration) % clip.duration) < .05) + motion.beats.length - 1) % motion.beats.length]
    const had = before && ['scrub', 'dunk', 'wring', 'shake', 'tap', 'rinse'].includes(before.pose) ? 1 : 0
    held = had + (held - had) * going
    if (now.pose === 'wring') { twist = 1.6 + .8 * Math.sin(t * 3.4); sag = .025; wide = .16 }
    else if (now.pose === 'shake') { sag = .05 + .03 * Math.sin(t * 11); wide = .34 }
    else if (now.pose === 'rinse' || now.pose === 'tap') { sag = .16; wide = .24 }
    else { sag = .08; wide = .24; wet = 1 }
    // Let go: the two ends drop into the basin and lie there.
    a.lerp(b.clone().set(basin.x - .1, basin.y, basin.z + .03), 1 - held)
    b.lerp(eye.clone().set(basin.x + .1, basin.y, basin.z - .03), 1 - held)
    cloth.shape(a, b, sag, wide, twist * held, wet || held < .9 ? basin.y - .012 : .05)
    // Fingers close on the cloth, and open to rest.
    self.close('L', .2 + .6 * held)
    self.close('R', .2 + .6 * held)
    // Somebody stopping by: lift the head to them and smile, hands still busy.
    if (attention > .01) {
      self.model.worldToLocal(eye.copy(watcher))
      const head = self.model.worldToLocal(self.bones.head.getWorldPosition(new T.Vector3()))
      const yaw = T.MathUtils.clamp(Math.atan2(-(eye.x - head.x), -(eye.z - head.z)), -1, 1)
      const pitch = T.MathUtils.clamp(Math.atan2(eye.y - head.y, Math.hypot(eye.x - head.x, eye.z - head.z)), -.3, .45)
      const want = new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, 0, 'YXZ'))
      const parent = self.bones.neck.parent!.getWorldQuaternion(new T.Quaternion()).invert()
      want.premultiply(parent.multiply(self.model.getWorldQuaternion(new T.Quaternion())))
      self.bones.neck.quaternion.slerp(new T.Quaternion().slerp(want, .4), attention)
      self.bones.head.quaternion.slerp(new T.Quaternion().slerp(want, .6), attention)
    }
    // A smile at the look up the street and at a visitor; effort while wringing.
    self.update(time, dt, Math.max(attention * .6, now.pose === 'look' ? .55 * going : 0))
  }
  return { model: group, person: self, update }
}
