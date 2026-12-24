import * as T from 'three'
import { figure } from '.'
import { living, onDraw } from './live'
import { lookAt, type Clip } from '../people/clip'
import { palmOf } from '../people/pose'
import { breathe, during, hands, soft, type Way } from './hands'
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
  const under = new T.Vector3(.031, -.104, -.004), rightTips = new T.Vector3(-.03, -.122, -.004)
  const way = (a: T.Vector3): Way => [a.x, a.y, a.z]
  // While dabbing the brow: the hand goes to the basin (.3 to 1.3 s), squeezes the cloth out, takes it to the
  // patient (from 2.4 s), and puts it back before the beat ends.
  const fetch = (t: number) => ({
    basin: soft((t - .2) / 1.15) * (1 - soft((t - 5.6) / .8)),
    squeeze: soft((t - 1.4) / .35) * soft((2.45 - t) / .35),
    brow: soft((t - 2.35) / 1.05) * (1 - soft((t - 4.75) / 1)),
    held: soft((t - 1.2) / .25) * (1 - soft((t - 6) / .3)),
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
      h.place('R', point.copy(theirHand).addScaledVector(theirPalm, .012), way(across), way(out.copy(theirPalm).negate()), holding)

      // Comfort: the other hand cups theirs from the far side and pats it.
      const cup = is('comfort') ? during(t, .5, stop, 1) : 0
      const pat = Math.max(0, Math.sin(after * 2.6)) ** 2 * during(t, travel + .4, stop - .6, .5)
      h.place('L', point.copy(theirHand).addScaledVector(theirPalm, -.022 - .028 * pat), [.35, .1, 1], way(theirPalm), cup)

      // The brow: the flannel out of the basin, wrung, then dabbed and drawn across.
      if (f) {
        h.place('L', point.set(.33, .925 + .1 * soft((t - 1.3) / .4) + .006 * Math.sin(t * 15) * f.squeeze, .27),
          [.55, -.25 - .3 * f.squeeze, .8], [-.15, -1, .1 - .5 * f.squeeze], f.basin * (1 - f.brow), under)
        const sweep = Math.sin((t - 3.3) * 2.1), lift = Math.max(0, Math.sin((t - 3.3) * 4.2 + 1.2))
        point.copy(brow).add(q.set(.032 * sweep, .014 + .022 * lift, .012 * sweep))
        h.place('L', point, [.25, -.12, 1], [-.1, -1, .15], f.brow, under)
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

    h.fingers('R', is('ready') ? .3 : is('pulse') && t > travel * .5 && t < stop - .6 ? .38 : is('comfort') && t < travel * .6 ? .2 : .55 + (is('comfort') ? .12 * Math.max(0, Math.sin(t * 2.4)) : 0), dt, time, .015)
    h.fingers('L', f ? .22 + .2 * f.held + .42 * f.squeeze : is('pulse') ? .5 : is('comfort') ? .45 : is('talk') ? .32
      : is('stroke') ? .2 + .15 * Math.sin(after * 3.3) : is('hush') ? .25 : .34, dt, time)
    self.update(time, dt, is('talk') || is('hush') ? .35 : 0)
    if (is('talk') && t > travel) face({ aa: .2 * Math.max(0, Math.sin(t * 9)) * ease(Math.sin(t * 2) + .9), pp: .2 * Math.max(0, Math.sin(t * 6.3)) })
    g.updateMatrixWorld(true)

    // The flannel: lying in the basin, or under the fingers, gathered into the fist while it is wrung.
    const taken = f?.held ?? 0, wrung = f?.squeeze ?? 0
    h.inHand('L', under, out)
    cloth.position.lerpVectors(lying, out, taken)
    h.dirInHand('L', h.palm('L'), across)
    h.dirInHand('L', q.set(0, -1, 0), along)
    along.addScaledVector(across, -along.dot(across)).normalize()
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
  const { bones, model, reach, close, update } = g
  // The hand the nurse holds lies on the edge of the drape, palm turned up to theirs.
  const held = hands(g, { bones, model, close } as unknown as Parameters<typeof hands>[1]), rest = new T.Vector3(...base.hands[0])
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
    close('R', .55 + .2 * grip)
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
