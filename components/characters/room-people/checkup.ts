import * as T from 'three'
import { living } from './live'
import type { Clip } from '../people/clip'
import doctorMotion from './doctor-motion.json'
import childMotion from './child-motion.json'

// The doctor examines the child on the table: listens to the chest, asks for a big breath, feels the forehead,
// looks down the throat, writes it up, explains and pats their head. The two clips share one timing
// (tools-project/motion/gestures.py), so they stay in step wherever each is drawn from.
const rubber = new T.MeshStandardMaterial({ color: '#1d1d1f', roughness: .55 })
const chrome = new T.MeshStandardMaterial({ color: '#c6c9c4', metalness: .55, roughness: .3 })
const paper = new T.MeshStandardMaterial({ color: '#ded7c2', roughness: .9 })
const wood = new T.MeshStandardMaterial({ color: '#c9a878', roughness: .7 })

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }
const up = new T.Vector3(0, 1, 0)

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
  const mesh = (geometry: T.BufferGeometry, material: T.Material) => {
    const o = new T.Mesh(geometry, material)
    g.add(o)
    return o
  }
  const piece = mesh(new T.CylinderGeometry(.026, .022, .018, 20), chrome)
  const stick = mesh(new T.BoxGeometry(.016, .004, .15), wood)
  const pad = mesh(new T.BoxGeometry(.1, .012, .14), paper), pencil = mesh(new T.CylinderGeometry(.004, .004, .12, 6), rubber)
  const ears = [hose(g, 8, .006), hose(g, 8, .006)], line = hose(g, 22, .007)
  const p = () => new T.Vector3()
  const palm = p(), other = p(), neck = p(), join = p(), end = p(), sag = p(), q = p()
  // A point given from a bone, in the group's own space.
  const at = (bone: T.Object3D, x: number, y: number, z: number, out: T.Vector3) => g.worldToLocal(bone.localToWorld(out.set(x, y, z)))
  const hand = (side: 'L' | 'R', out: T.Vector3) => {
    at(bones[`hand${side}`], 0, 0, 0, out)
    at(bones[`elbow${side}`], 0, 0, 0, q)
    return out.addScaledVector(q.subVectors(out, q).normalize(), .07)
  }

  run((time, dt) => {
    const now = motion.apply(time, (now, left, right) => {
      const t = now.t, held = t - now.travel, work = ease(held / .5) * ease((now.hold - held) / .4)
      if (now.beat.startsWith('listen')) {
        // Move the piece a little, stop, listen.
        const n = Math.floor(Math.max(0, held) / 1.4), u = ease(((Math.max(0, held) / 1.4) % 1) / .3)
        const spot = (i: number) => [Math.sin(i * 2.6) * .025, Math.cos(i * 1.9) * .022]
        right.x += (spot(n)[0] * u + spot(n - 1)[0] * (1 - u)) * work
        right.y += (spot(n)[1] * u + spot(n - 1)[1] * (1 - u)) * work
      }
      if (now.beat === 'throat') right.y += .012 * Math.sin(t * 2.6) * work
      if (now.beat === 'write') {
        right.x += .03 * Math.sin(t * 9) * work * ease(Math.sin(t * 2.1) * 2 + .8)
        right.y += .008 * Math.sin(t * 13) * work
      }
      if (now.beat === 'tell') {
        right.y += .06 * Math.sin(t * 3.1) * work
        right.z -= .04 * Math.sin(t * 2.2) * work
      }
      if (now.beat === 'pat') {
        const tap = Math.max(0, Math.sin(held * 7)) * work * ease((1.6 - held) / .3)
        right.y += .035 * tap
      }
    })
    const beat = now.beat, t = now.t
    // A nod as the news is given.
    if (beat === 'tell') bones.head.rotateX(-.07 * Math.max(0, Math.sin(t * 4.4)))
    self.close('L', beat === 'write' ? .5 : .25)
    self.close('R', beat === 'pat' || beat === 'tell' ? .2 : .55)
    self.update(time, dt, beat === 'pat' || beat === 'tell' ? .5 * ease(t / 1.2) : 0)
    if (beat === 'tell' || beat === 'breathe') face({ aa: .28 * Math.max(0, Math.sin(t * 11)) * ease(Math.sin(t * 2.3) + .9), pp: .2 * Math.max(0, Math.sin(t * 7)) })
    g.updateMatrixWorld(true)
    hand('R', palm)
    hand('L', other)

    // The stethoscope: the piece is in their fingers while they listen and hangs on their chest otherwise.
    at(bones.neck, 0, -.17, -.13, join)
    const listening = beat.startsWith('listen') || beat === 'breathe'
    const before = motion.at(time - t - .05).beat
    const wasListening = before.startsWith('listen') || before === 'breathe'
    const holding = listening ? wasListening ? 1 : ease(t / now.travel) : wasListening ? 1 - ease(t / .7) : 0
    at(bones.torso, .05, .1, -.16, end).lerp(q.copy(palm).add(new T.Vector3(0, -.004, .028)), holding)
    piece.position.copy(end)
    piece.rotation.set(Math.PI / 2, 0, 0)
    sag.copy(join).lerp(end, .5).y -= .11
    line(join, sag, end)
    for (const [i, side] of [-1, 1].entries()) ears[i](at(bones.neck, side * .07, .02, .02, neck), at(bones.neck, side * .08, -.06, -.08, other.clone()), join)
    hand('L', other)

    stick.visible = beat === 'throat' && t > now.travel * .5
    stick.position.copy(palm).add(q.set(-.015, .005, .06))
    stick.rotation.set(-.1, -.25, 0)
    pad.visible = pencil.visible = beat === 'write' && t > now.travel * .4
    pad.position.copy(other).add(q.set(-.02, .02, .03))
    pad.rotation.set(-.5, 0, 0)
    pencil.position.copy(palm).add(q.set(0, -.005, .025))
    pencil.rotation.set(-1, 0, -.4)
  })
  return Object.assign(g, { bones })
}

function child() {
  const { g, self, motion, face, run } = living('boy', { top: '#c8b28a', bottom: '#3f5c78' }, childMotion as Clip, .27)
  const { bones } = self
  // A six-year-old's head is a larger share of the height than a grown model scaled down.
  bones.head.scale.setScalar(1.11)
  run((time, dt) => {
    const now = motion.apply(time, (now, left, right) => {
      const t = now.t, held = t - now.travel, work = ease(held / .5) * ease((now.hold - held) / .4)
      // Scratching an ear while the doctor explains.
      if (now.beat === 'tell') right.y += .018 * Math.sin(t * 14) * work * ease(Math.sin(t * 1.9) * 2)
    })
    const beat = now.beat, t = now.t, held = t - now.travel
    const settled = ease(held / .5) * ease((now.hold - held) / .4)
    // Breathing, and one great breath when asked.
    const great = beat === 'breathe' ? Math.sin(Math.PI * ease(held / 2.6)) : 0
    bones.torso.rotateX(.018 * Math.sin(time * 1.9) + .09 * great)
    bones.torso.scale.set(1 + .035 * great, 1, 1 + .06 * great)
    // Legs swing when nothing is being asked.
    const swing = beat === 'write' || beat === 'tell' || beat === 'ready' ? ease(t / 1.5) * ease((now.travel + now.hold - t) / .8) : 0
    bones.kneeL.rotateX(.3 * Math.sin(time * 4.2) * swing)
    bones.kneeR.rotateX(.3 * Math.sin(time * 4.2 + 2.4) * swing)
    // A nod to what the doctor says, and a shoulder shrug under the pat.
    if (beat === 'tell') bones.head.rotateX(-.13 * Math.max(0, Math.sin(held * 3.4)) * settled)
    if (beat === 'pat') bones.head.rotateZ(.08 * Math.sin(held * 7) * settled * ease((1.6 - held) / .3))
    self.close('L', .2)
    self.close('R', .3)
    self.update(time, dt, beat === 'pat' ? settled : beat === 'ready' ? .4 : 0)
    face({
      aa: beat === 'throat' ? .9 * settled : beat === 'breathe' ? .45 * great : 0,
      worry: beat === 'throat' || beat === 'listen1' ? .3 : beat === 'pat' ? 0 : .12,
    })
  })
  return g
}

export const checkup: Record<string, () => T.Object3D> = { doctor, childpatient: child }
