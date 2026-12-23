import * as T from 'three'
import { figure } from '.'
import { living, onDraw } from './live'
import { lookAt, type Clip } from '../people/clip'
import { b1Part } from '../../architecture/b1-parts'
import surgeonMotion from './surgeon-motion.json'
import nurseMotion from './nurse-motion.json'

// The wait before the operation. The doctor looks over and wipes the forceps and glances at the clock; the nurse
// holds the patient's hand, wrings out a cloth from a basin to wipe their brow, takes their pulse and strokes their hair; the patient breathes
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
      // Looked over at chest height, where they do not stand in front of the doctor's own face.
      const turning = ease(t / now.travel)
      right.y -= .15 * (now.beat === 'comfort' ? 1 : now.beat === 'ready' ? turning : now.beat === 'brow' ? 1 - turning : 0)
      // Waiting through the talk, the forceps stay up in front of the waist, not trailing by the hip.
      const waiting = (beat: string) => beat === 'talk' || beat === 'look' || beat === 'stroke' || beat === 'hush'
      const up = waiting(now.beat) ? turning : now.beat === 'pulse' ? 1 - turning : now.beat === 'ready' ? 1 - turning : 0
      right.y += .1 * up
      right.z -= .06 * up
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
      // Upright while looked over; laid across towards the cloth while being wiped; tipped forward while talking.
      const across = beat === 'brow' || beat === 'pulse', down = beat === 'talk' || beat === 'look' || beat === 'stroke' || beat === 'hush'
      if (across) along.subVectors(other, at).normalize().lerp(up, .35).normalize()
      else if (down) along.set(.12, .92, .36).normalize()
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
  const drips = [0, 1, 2].map(() => new T.Mesh(new T.SphereGeometry(.006, 6, 4), water))
  g.add(basin, ...drips)
  const q = new T.Vector3(), held = new T.Vector3(), lying = new T.Vector3(.36, .875, .29)
  // While dabbing the brow: the hand goes to the basin (.2 to 1.2 s), squeezes the cloth out, takes it to the
  // patient (from 2.4 s), and puts it back before the beat ends.
  const fetch = (t: number) => ({
    basin: ease((t - .2) / 1) * (1 - ease((t - 5.9) / .5)),
    squeeze: ease((t - 1.35) / .25) * ease((2.4 - t) / .25),
    brow: ease((t - 2.4) / .8) * (1 - ease((t - 4.9) / .8)),
    held: ease((t - 1.15) / .25) * (1 - ease((t - 5.75) / .25)),
  })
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
        const f = fetch(t)
        left.lerp(q.set(-.33, .95 + .09 * f.squeeze, -.24), f.basin)
        left.y += .012 * Math.sin(t * 16) * f.squeeze
        // Dab, then a long stroke across.
        const sweep = Math.sin((t - 3.2) * 2.2), lift = Math.max(0, Math.sin((t - 3.2) * 4.4 + 1.2))
        on(left, kid.bones.head, .035 * sweep, .11, -.095, f.brow, -.01, .025 + .02 * lift, 0)
        wrist = -.5 * f.brow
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
    const f = beat === 'brow' ? fetch(t) : null
    // Watch the basin while taking the cloth up and putting it back.
    if (f) lookAt(self, basin.getWorldPosition(q), .85 * f.basin * (1 - f.brow))
    self.close('L', f ? .2 + .45 * f.held + .35 * f.squeeze : .2)
    self.update(time, dt, beat === 'talk' || beat === 'hush' ? .35 : 0)
    if (beat === 'talk' && t > now.travel) face({ aa: .2 * Math.max(0, Math.sin(t * 9)) * ease(Math.sin(t * 2) + .9), pp: .2 * Math.max(0, Math.sin(t * 6.3)) })
    g.updateMatrixWorld(true)
    palm(g, bones, 'L', held)
    const taken = f?.held ?? 0
    held.y -= .012
    cloth.position.lerpVectors(lying, held, taken)
    cloth.scale.set(1 - .35 * (f?.squeeze ?? 0), 1 + 1.2 * (f?.squeeze ?? 0), 1 - .3 * (f?.squeeze ?? 0))
    drips.forEach((drip, i) => {
      const fall = (time * 2.6 + i / 3) % 1
      drip.visible = (f?.squeeze ?? 0) > .6
      drip.position.set(cloth.position.x + .012 * (i - 1), cloth.position.y - .02 - (cloth.position.y - .9) * fall * fall, cloth.position.z)
    })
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
  const { bones, model, reach, close, update } = g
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
    close('R', .75 + .25 * grip)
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
    elbow.set(-.45, -1, .25).lerp(up, Math.min(1, 4 * Math.max(hurt, hide)))
    reach('L', g.localToWorld(hand), elbow)
    close('L', .8 - .45 * hide + .2 * Math.max(0, Math.sin(time * (hurt > .5 ? 2.6 : .8))))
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
