import * as T from 'three'
import { figure } from '.'
import { living, onDraw } from './live'
import type { Clip } from '../people/clip'
import { b1Part } from '../../architecture/b1-parts'
import surgeonMotion from './surgeon-motion.json'
import nurseMotion from './nurse-motion.json'

// The wait before the operation. The doctor looks over and wipes the forceps and glances at the clock; the nurse
// holds the patient's hand, wipes their brow, takes their pulse and strokes their hair; the patient breathes
// unevenly, turns their head to the nurse and away and grips back. The two clips share one timing.
const linen = new T.MeshStandardMaterial({ color: '#e9e6dc', roughness: .95 })

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }

// The patient on the table, so the nurse's hands can find them.
const patients: { g: T.Object3D, bones: ReturnType<typeof figure>['bones'] }[] = []

// Where a hand's palm is, in the group's own space.
function palm(g: T.Object3D, bones: ReturnType<typeof figure>['bones'], side: 'L' | 'R', out: T.Vector3) {
  const elbow = g.worldToLocal(bones[`elbow${side}`].getWorldPosition(new T.Vector3()))
  g.worldToLocal(bones[`hand${side}`].getWorldPosition(out))
  return out.addScaledVector(elbow.subVectors(out, elbow).normalize(), .07)
}

// A doctor trained over the border, with no licence here. He holds ovum (placenta) forceps up, away from the patient.
function doctor() {
  const { g, self, motion, face, run } = living('surgeon', { top: '#ffffff', bottom: '#4a4c52' }, surgeonMotion as Clip)
  const tool = b1Part(g, 'ovum-forceps') ? g.children[g.children.length - 1] : null
  tool?.scale.setScalar(1.2)
  const rag = new T.Mesh(new T.BoxGeometry(.075, .02, .065), linen)
  g.add(rag)
  const along = new T.Vector3(), at = new T.Vector3(), other = new T.Vector3(), up = new T.Vector3(0, 1, 0)
  run((time, dt) => {
    let wipe = 0
    const now = motion.apply(time, (now, left, right) => {
      const t = now.t, held = t - now.travel, work = ease(held / .5) * ease((now.hold - held) / .4)
      if (now.beat === 'brow' || now.beat === 'pulse') {
        // Draw the cloth along the blades, turn them to the light, draw again.
        wipe = work * ease(Math.sin(held * 1.4) * 2 + 1)
        left.y += .06 * Math.sin(held * 4.5) * wipe
        left.x += .02 * Math.sin(held * 4.5) * wipe
      }
      if (now.beat === 'comfort' || now.beat === 'ready') {
        right.y += .02 * Math.sin(held * 1.7) * work
        right.x += .025 * Math.sin(held * 1.1) * work
      }
      if (now.beat === 'talk' || now.beat === 'stroke') {
        left.y += .045 * Math.sin(held * 2.8) * work
        left.z -= .03 * Math.sin(held * 2.1) * work
      }
    })
    const beat = now.beat, t = now.t
    const talking = (beat === 'talk' || beat === 'stroke') && t > now.travel
    if (talking) self.bones.head.rotateX(-.06 * Math.max(0, Math.sin(t * 4.1)))
    self.close('R', .75)
    self.close('L', beat === 'brow' || beat === 'pulse' ? .6 : .25)
    self.update(time, dt)
    if (talking) face({ aa: .25 * Math.max(0, Math.sin(t * 10)) * ease(Math.sin(t * 2.3) + .9), pp: .2 * Math.max(0, Math.sin(t * 7)) })
    g.updateMatrixWorld(true)
    palm(g, self.bones, 'R', at)
    palm(g, self.bones, 'L', other)
    if (tool) {
      // Upright while looked over; laid across towards the cloth while being wiped; pointed down while talking.
      const across = beat === 'brow' || beat === 'pulse', down = beat === 'talk' || beat === 'look' || beat === 'stroke' || beat === 'hush'
      if (across) along.subVectors(other, at).normalize().lerp(up, .35).normalize()
      else if (down) along.set(.1, -.75, .65).normalize()
      else along.set(.14 + .25 * Math.sin(time * .9), .95, .1).normalize()
      const before = new T.Vector3(0, 1, 0).applyQuaternion(tool.quaternion)
      before.lerp(along, Math.min(1, dt * 6)).normalize()
      tool.quaternion.setFromUnitVectors(up, before)
      tool.position.copy(at).addScaledVector(before, -.05)
    }
    rag.visible = beat === 'brow' || beat === 'pulse'
    rag.position.copy(other)
    rag.rotation.set(.4, .3, Math.sin(time * 4.5) * .3 * wipe)
  })
  return g
}

function nurse() {
  const { g, self, motion, face, run } = living('nurse', { top: '#f4f4ee', bottom: '#f4f4ee' }, nurseMotion as Clip)
  const { bones } = self
  if (b1Part(bones.head, 'nurse-cap')) bones.head.children[bones.head.children.length - 1].position.y = .152
  const cloth = new T.Mesh(new T.BoxGeometry(.07, .018, .09), linen)
  g.add(cloth)
  const q = new T.Vector3(), held = new T.Vector3()
  run((time, dt) => {
    const kid = patients.find(c => c.g.parent === g.parent)
    let wrist = 0
    const now = motion.apply(time, (now, left, right) => {
      if (!kid) return
      const t = now.t, after = t - now.travel
      const touch = ease((t - now.travel * .4) / .7) * ease((now.travel + now.hold - t + .5) / .6)
      // Model space from a point given from one of the patient's bones, offset towards the nurse.
      const on = (hand: T.Vector3, bone: T.Object3D, x: number, y: number, z: number, weight: number, dx: number, dy: number, dz: number) => {
        self.model.worldToLocal(bone.localToWorld(q.set(x, y, z)))
        hand.lerp(q.set(q.x + dx, q.y + dy, q.z + dz), weight)
      }
      const theirs = kid.bones.handR
      // The hand they hold stays held; it is let go only to stand up straight.
      const holding = now.beat === 'ready' ? 1 - ease(t / now.travel) : now.beat === 'comfort' ? ease(t / now.travel) : 1
      on(right, theirs, 0, -.05, 0, holding, -.015, .022, .005)
      if (now.beat === 'comfort') {
        on(left, theirs, 0, -.03, 0, touch, -.03, -.015, -.01)
        left.y += .012 * Math.max(0, Math.sin(after * 2.4)) * touch
      }
      if (now.beat === 'brow') {
        // Dab, then a long stroke across.
        const sweep = Math.sin(after * 2.2), lift = Math.max(0, Math.sin(after * 4.4 + 1.2))
        on(left, kid.bones.head, .035 * sweep, .11, -.095, touch, -.01, .025 + .02 * lift, 0)
        wrist = -.5 * touch
      }
      if (now.beat === 'talk') {
        on(left, theirs, 0, -.02, 0, touch, -.01, .045 + .014 * Math.sin(after * 3), 0)
        wrist = -.4 * touch
      }
      if (now.beat === 'pulse') {
        on(left, theirs, 0, .02, 0, touch, -.02, .035, -.01)
        wrist = -.55 * touch
      }
      if (now.beat === 'stroke') {
        const u = (after / 1.7) % 1, down = ease(u / .65), back = ease((u - .65) / .35)
        const along = down * (1 - back)
        on(left, kid.bones.head, .01, .17 - .07 * along, -.05, touch, -.02, .015 + .045 * Math.sin(Math.PI * back), 0)
        wrist = -.6 * touch
      }
    })
    const beat = now.beat, t = now.t
    if (beat === 'talk') bones.head.rotateX(-.06 * Math.max(0, Math.sin(t * 3.6)))
    if (beat === 'look') bones.head.rotateX(-.12 * Math.max(0, Math.sin((t - now.travel) * 4)) * ease((t - now.travel) / .4) * ease((now.travel + 2 - t) / .4))
    bones.handL.rotation.set(wrist, 0, 0)
    self.close('R', .55 + (beat === 'comfort' ? .15 * Math.max(0, Math.sin(t * 2.4)) : 0))
    self.close('L', beat === 'brow' ? .45 : .2)
    self.update(time, dt, beat === 'talk' || beat === 'hush' ? .35 : 0)
    if (beat === 'talk' && t > now.travel) face({ aa: .2 * Math.max(0, Math.sin(t * 9)) * ease(Math.sin(t * 2) + .9), pp: .2 * Math.max(0, Math.sin(t * 6.3)) })
    g.updateMatrixWorld(true)
    palm(g, bones, 'L', held)
    cloth.visible = beat === 'brow' && t > now.travel * .3
    cloth.position.copy(held).y -= .012
  })
  return g
}

function patient() {
  const base = {
    who: 'patient' as const, top: '#b4ccc4', bottom: '#b4ccc4', y: .94, lie: true, nod: .1, closed: .9,
    // One hand holds the sheet at their chest, the other grips the edge of the table.
    hands: [[-.05, 1.1, -1.12], [.32, .85, -1.29]] as [[number, number, number], [number, number, number]],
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
  const { bones, model, close, update } = g
  patients.push({ g, bones })
  const faces: T.Mesh[] = []
  model.traverse(o => { if ((o as T.Mesh).morphTargetDictionary) faces.push(o as T.Mesh) })
  const length = surgeonMotion.frames.length / surgeonMotion.fps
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
    close('R', .75 + .25 * grip)
    close('L', .8 + .2 * Math.max(0, Math.sin(time * .8)))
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
