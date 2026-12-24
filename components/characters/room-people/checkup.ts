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
  const mesh = (geometry: T.BufferGeometry, material: T.Material) => {
    const o = new T.Mesh(geometry, material)
    g.add(o)
    return o
  }
  const piece = mesh(new T.CylinderGeometry(.038, .032, .024, 20), chrome)
  const stick = mesh(new T.BoxGeometry(.026, .006, .15), wood)
  const pad = mesh(new T.BoxGeometry(.15, .014, .2), paper), pencil = mesh(new T.CylinderGeometry(.007, .007, .15, 6), rubber)
  const ears = [hose(g, 8, .006), hose(g, 8, .006)], line = hose(g, 22, .007)
  const p = () => new T.Vector3()
  const palm = p(), other = p(), neck = p(), join = p(), end = p(), sag = p(), q = p()
  // A point given from a bone, in the group's own space.
  let spotX = 0, spotY = 0
  const at = (bone: T.Object3D, x: number, y: number, z: number, out: T.Vector3) => g.worldToLocal(bone.localToWorld(out.set(x, y, z)))
  const hand = (side: 'L' | 'R', out: T.Vector3) => {
    at(bones[`hand${side}`], 0, 0, 0, out)
    at(bones[`elbow${side}`], 0, 0, 0, q)
    return out.addScaledVector(q.subVectors(out, q).normalize(), .07)
  }

  // Put a hand on a point of the child, given from one of their bones, a little towards the doctor.
  const on = (palm: T.Vector3, bone: T.Object3D, x: number, y: number, z: number, weight: number, off: number[]) => {
    self.model.worldToLocal(bone.localToWorld(q.set(x, y, z)))
    palm.lerp(q.set(q.x + off[0], q.y + off[1], q.z + off[2]), weight)
  }
  // The same point in the group's own space, for what rests there.
  const spot = p()

  run((time, dt) => {
    const kid = patients.find(c => c.g.parent === g.parent)?.bones
    let wrist = 0, leftWrist = 0
    const now = motion.apply(time, (now, left, right) => {
      const t = now.t, held = t - now.travel, work = ease(held / .5) * ease((now.hold - held) / .4)
      if (now.beat.startsWith('listen')) {
        // Move the piece a little, stop, listen.
 
      }
      if (kid) {
        const touch = ease((t - now.travel * .4) / .7) * ease((now.travel + now.hold - t + .4) / .6)
        const listen = now.beat.startsWith('listen') || now.beat === 'breathe'
        if (listen) {
          chestSpot(now)
          on(right, kid.torso, spotX, spotY, -.1, ease(t / now.travel), [.012, -.004, .035])
          if (now.beat !== 'breathe') on(left, kid.armR, -.02, .045, 0, touch, [0, 0, .03])
          wrist = -.2 * touch
          leftWrist = -.35 * touch
        }
        if (now.beat === 'forehead') {
          on(left, kid.head, .01, .115, -.095, touch, [-.012, -.02, .016])
          leftWrist = -.25 * touch
        }
        if (now.beat === 'throat') {
          on(right, kid.head, 0, .03, -.095, touch, [.04, -.035, .11])
          on(left, kid.head, .085, .085, -.03, touch, [-.015, 0, .02])
        }
        if (now.beat === 'pat') {
          // Two or three strokes over the crown, then the hand comes down to rest on the child's shoulder.
          const here = ease(t / now.travel) * ease((now.travel + now.hold - t) / .45)
          const rest = ease((held - 1.5) / .6)
          const stroke = Math.sin(Math.max(0, held) * 7.5) * (1 - rest)
          on(right, kid.head, 0, .165, -.01 + .035 * stroke, here, [.005, -.006 + .008 * Math.abs(stroke), .02])
          on(right, kid.armL, -.005, .035, 0, rest * here, [.005, .005, .04])
          wrist = -(1.05 - .75 * rest) * here
        }
      }
      if (now.beat === 'write') {
        right.x += .03 * Math.sin(t * 9) * work * ease(Math.sin(t * 2.1) * 2 + .8)
        right.y += .008 * Math.sin(t * 13) * work
      }
      if (now.beat === 'tell') {
        right.y += .06 * Math.sin(t * 3.1) * work
        right.z -= .04 * Math.sin(t * 2.2) * work
      }
    })
    const beat = now.beat, t = now.t
    // A nod as the news is given.
    if (beat === 'tell') bones.head.rotateX(-.07 * Math.max(0, Math.sin(t * 4.4)))
    self.close('L', beat === 'write' ? .5 : .25)
    self.close('R', beat === 'pat' || beat === 'tell' ? .2 : .55)
    bones.handR.rotation.set(wrist, 0, 0)
    bones.handL.rotation.set(leftWrist, 0, 0)
    // Looks up from the notes at the child, once.
    if (beat === 'write') bones.head.rotateX(.32 * bump(t - now.travel, 2.4, 4))
    self.update(time, dt, beat === 'pat' || beat === 'tell' ? .5 * ease(t / 1.2) : 0)
    if (beat === 'tell' || beat === 'breathe') face({ aa: .28 * Math.max(0, Math.sin(t * 11)) * ease(Math.sin(t * 2.3) + .9), pp: .2 * Math.max(0, Math.sin(t * 7)) })
    g.updateMatrixWorld(true)
    hand('R', palm)
    hand('L', other)

    // The stethoscope: the piece is in their fingers while they listen and hangs on their chest otherwise.
    // Where the two ear tubes meet, clear of the shirt front.
    at(bones.torso, 0, .34, -.128, join)
    const listening = beat.startsWith('listen') || beat === 'breathe'
    const before = motion.at(time - t - .05).beat
    const wasListening = before.startsWith('listen') || before === 'breathe'
    const holding = listening ? wasListening ? 1 : ease(t / now.travel) : wasListening ? 1 - ease(t / .7) : 0
    // On the chest it stays on the child, moving with their breath.
    if (kid && listening) {
      chestSpot(now)
      at(kid.torso, spotX, spotY, -.098, spot)
    } else spot.copy(palm)
    at(bones.torso, .05, .1, -.16, end).lerp(spot.lerp(palm, .25), holding)
    piece.position.copy(end)
    piece.rotation.set(Math.PI / 2, 0, 0)
    sag.copy(join).lerp(end, .5).y -= .11
    // The slack hangs in front of the body, not through it.
    bones.torso.worldToLocal(g.localToWorld(sag)).z = Math.min(sag.z, -.17)
    g.worldToLocal(bones.torso.localToWorld(sag))
    line(join, sag, end)
    for (const [i, side] of [-1, 1].entries()) ears[i](at(bones.neck, side * .07, .02, .02, neck).lerp(at(bones.head, side * .072, .075, -.015, q.clone()), holding), at(bones.torso, side * .068, .45, -.085, other.clone()), join)
    hand('L', other)

    stick.visible = beat === 'throat' && t > now.travel * .5
    // From the fingers to the child's mouth.
    if (kid && stick.visible) {
      at(kid.head, 0, .014, -.08, spot)
      stick.position.copy(palm).lerp(spot, .55)
      stick.lookAt(g.localToWorld(q.copy(spot)))
      stick.scale.z = palm.distanceTo(spot) / .15 * 1.15
    }
    pad.visible = pencil.visible = beat === 'write' && t > now.travel * .4
    pad.position.copy(other).add(q.set(-.055, .022, .025))
    pad.rotation.set(-.45, 0, 0)
    // The point stays on the page and runs along in bursts.
    const run = ((t * .5) % 1) * ease(Math.sin(t * 2.1) * 2 + .8)
    spot.copy(pad.position).add(q.set(.03 - .06 * run, .012 + .002 * Math.sin(t * 19), .008 * Math.sin(t * 13)))
    neck.copy(palm).add(q.set(.004, .02, .005))
    pencil.position.copy(spot).lerp(neck, .5)
    pencil.quaternion.setFromUnitVectors(up, q.subVectors(neck, spot).normalize())
    pencil.scale.y = Math.max(.6, neck.distanceTo(spot) / .12 * 1.2)
  })
  return Object.assign(g, { bones })

  // Three places the doctor listens, on the child's chest.
  function chestSpot(now: { beat: string, t: number, travel: number }) {
    const places = { listen1: [-.05, .19], listen2: [.05, .19], breathe: [.01, .16], listen3: [-.02, .1] } as const
    const [x, y] = places[now.beat as keyof typeof places] ?? [0, .16]
    // A second spot half way through, lifted and set down.
    const half = ease((now.t - now.travel - 1.9) / .4)
    spotX = x + .03 * half
    spotY = y - .03 * half + .02 * Math.sin(Math.PI * half)
  }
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
  const { g, self, motion, face, run } = living('boy', { top: '#c8b28a', bottom: '#3f5c78' }, childMotion as Clip, .27)
  const { bones } = self
  // A six-year-old's head is a larger share of the height than a grown model scaled down.
  bones.head.scale.setScalar(1.11)
  patients.push({ g, bones })
  const mouth = new T.Vector3()
  let spin = 0
  const toy = pinwheel(), palm = new T.Vector3(), elbow = new T.Vector3()
  g.add(toy.g)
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
    self.close('L', .85)
    self.close('R', .3)
    self.update(time, dt, beat === 'pat' ? settled : beat === 'ready' ? .4 : lift * (1 - puff))
    face({
      aa: Math.max(beat === 'throat' ? .9 * settled : beat === 'breathe' ? .45 * great * (1 - puff) : 0, .22 * puff),
      worry: beat === 'throat' || beat === 'listen1' ? .3 : beat === 'pat' ? 0 : .12,
    })
    g.updateMatrixWorld(true)
    g.worldToLocal(bones.handL.getWorldPosition(palm))
    g.worldToLocal(bones.elbowL.getWorldPosition(elbow))
    palm.addScaledVector(elbow.subVectors(palm, elbow).normalize(), .05)
    toy.g.position.copy(palm).y -= .04
    // Upright when held up, leaning over the knees otherwise, turned so it can be seen from the side.
    toy.g.rotation.set(.45 * (1 - lift), -.9, -.25 * (1 - lift), 'YXZ')
    spin += dt * (.6 + 16 * puff + (beat === 'write' ? 3 * lift : 0))
    toy.wheel.rotation.z = spin
  })
  return g
}

export const checkup: Record<string, () => T.Object3D> = { doctor, childpatient: child }
