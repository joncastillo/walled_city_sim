// Two who sit apart from the rest. The seamstress hems by hand: stitch and draw the thread high, hold the work
// up, bite the thread, ease their neck, smooth the seam. The one waiting at the clinic watches the television,
// coughs, leans in, turns to wave when the child on the table looks over (their loop is as long as the
// check-up's), rubs their knee and nods off.
import * as T from 'three'
import { drinking, mug } from '../people/mug'
import { hands, soft, sip as drink, turnHand, wristAct, type Wrist } from './hands'
import { HAND_SHAPES, alive, change, idle, mixShapes, pinch, pinched, type HandShape } from './fingers'
import { holdOf, palmOf, palmRound } from '../people/pose'
import type { Side } from '../people/skeleton'
import { living } from './live'
import { steel } from './things'
import type { Clip } from '../people/clip'
import sew from './sew-motion.json'
import sewPlan from './sew-plan.json'
import { fanHandle, palmFan } from '../people/palm-fan'
import wait from './wait-motion.json'

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }
const linen = new T.MeshStandardMaterial({ color: '#5f7f9c', roughness: .95, side: T.DoubleSide })
const thread = new T.MeshStandardMaterial({ color: '#c4382c', roughness: .8 })
const up = new T.Vector3(0, 1, 0)

export function handsOf(g: T.Object3D, bones: ReturnType<typeof living>['self']['bones']) {
  const q = new T.Vector3()
  return (side: 'L' | 'R', out: T.Vector3) => {
    g.worldToLocal(bones[`hand${side}`].getWorldPosition(out))
    g.worldToLocal(bones[`elbow${side}`].getWorldPosition(q))
    return out.addScaledVector(q.subVectors(out, q).normalize(), .07)
  }
}

export function rod(radius: number, material: T.Material) {
  const mesh = new T.Mesh(new T.CylinderGeometry(radius, radius, 1, 5), material)
  const way = new T.Vector3()
  return { mesh, between(a: T.Vector3, b: T.Vector3) {
    way.subVectors(b, a)
    mesh.position.copy(a).addScaledVector(way, .5)
    mesh.scale.y = Math.max(.001, way.length())
    mesh.quaternion.setFromUnitVectors(up, way.normalize())
  } }
}

// How the wrists lie for each job: fingers and palm in model space (they face -Z, their right hand towards +X).
const stitching: Record<Side, Wrist> = { L: [[.45, .3, -.84], [.75, -.4, .32], 1], R: [[-.5, .35, -.8], [-.92, -.3, .24], .5] }
const flat: Record<Side, Wrist> = { L: [[.22, -.2, -.95], [.05, -1, .16], 1], R: [[-.22, -.2, -.95], [-.05, -1, .16], 1] }
const sewingWrists: Record<string, Partial<Record<Side, Wrist>>> = {
  sew: stitching, sew2: stitching, sew3: stitching, sew4: stitching,
  inspect: { L: [[.42, .2, -.88], [.9, -.2, .36], 1], R: [[-.42, .2, -.88], [-.9, -.2, .36], 1] },
  bite: { L: [[.55, .6, -.58], [.6, 0, .8], 1], R: [[-.55, .6, -.58], [-.6, 0, .8], 1] },
  rub: { L: flat.L }, smooth: flat,
}

function seamstress() {
  const { g, self, motion, run } = living('clerk', { top: '#c4885a' }, sew as Clip, 0, sewPlan)
  // The piece being hemmed: a sheet hung from its held edge, the rest of it lying on the bench.
  const geometry = new T.PlaneGeometry(1, 1, 12, 12)
  // Rewritten every frame, so the batcher must leave it alone.
  geometry.userData.live = true
  const cloth = new T.Mesh(geometry, linen), needle = rod(.0034, steel), line = rod(.003, thread)
  cloth.frustumCulled = false
  const bench = .805
  function hang(a: T.Vector3, b: T.Vector3) {
    // The room copies every geometry as it stands the piece, so ask the mesh for its own.
    const at = cloth.geometry.getAttribute('position') as T.BufferAttribute
    for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) {
      const u = i / 12, v = j / 12 * .4
      const x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u - .012 * Math.sin(Math.PI * u), z = a.z + (b.z - a.z) * u
      // Falls from the edge until it meets the bench, then runs away from her across it.
      const drop = Math.min(v, Math.max(0, y - bench)), run = v - drop
      const fold = .007 * Math.sin(u * 19 + v * 40) * Math.min(1, v * 12)
      at.setXYZ(j * 13 + i, x, Math.max(bench + .004 * Math.sin(u * 23) * Math.sin(v * 50) + .003, y - drop + fold), z + run + .25 * drop + fold)
    }
    at.needsUpdate = true
    cloth.geometry.computeVertexNormals()
  }
  g.add(cloth, needle.mesh, line.mesh)
  // Their tea on the bench by their right hand, drunk when the hem has been looked to.
  const cup = mug(), saucer = new T.Vector3(-.3, bench + .047, .42)
  g.add(cup)
  // The row of stitches lengthening along the hem, one for every draw of the needle.
  const white = new T.MeshStandardMaterial({ color: '#f4efe0', emissive: '#56524a', roughness: .8 })
  const stitches = Array.from({ length: 22 }, () => new T.Mesh(new T.BoxGeometry(.008, .0045, .0045), white))
  g.add(...stitches)
  const draws = (sew as Clip).beats.filter(x => x.name.startsWith('sew'))
  const length = (sew as Clip).frames.length / (sew as Clip).fps
  const from = new T.Vector3(), to = new T.Vector3()
  // What each hand's fingers do in a beat: the needle and the hem are pinched, the neck rubbed with soft fingers
  // and the seam smoothed with them laid out flat.
  const soft = mixShapes(HAND_SHAPES.rest, HAND_SHAPES.flat, .4), laid = mixShapes(HAND_SHAPES.flat, HAND_SHAPES.rest, .15)
  const sewingPinch = (name: string) => name.startsWith('sew') || name === 'bite' || name === 'inspect'
  const fingersFor = (name: string, side: Side, time: number): HandShape => {
    const phase = side === 'L' ? 2.1 : 0
    // A pinch holds still but for a breath of movement.
    if (sewingPinch(name)) return alive(pinch(self, side, side === 'R' ? .013 : .009), time, phase, .12)
    if (name === 'smooth') return alive(laid, time, phase, .3)
    if (name === 'rub') return alive(side === 'R' ? soft : laid, time, phase, side === 'R' ? 1.6 : .5)
    return idle(time, phase)
  }
  // A point on the cloth, a way along the hem (i) and in from it (j).
  const onCloth = (i: number, j: number, out: T.Vector3) => {
    const at = cloth.geometry.getAttribute('position') as T.BufferAttribute, k = Math.min(11, Math.floor(i))
    return out.fromBufferAttribute(at, j * 13 + k).lerp(from.fromBufferAttribute(at, j * 13 + k + 1), i - k)
  }
  const L = new T.Vector3(), R = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3()
  const edgeA = new T.Vector3(), edgeB = new T.Vector3(), edge = new T.Vector3()
  run((time, dt) => {
    let stitching = 0, u = 0
    const now = motion.apply(time, (now, left, right) => {
      const t = now.t, held = t - now.travel, work = ease(held / .5) * ease((now.hold - held) / .5)
      if (now.beat.startsWith('sew')) {
        stitching = work
        // In at the hem, out, and the thread drawn up and away; a pause every few stitches.
        u = (held / 1.5) % 1
        const swing = (from: number, to: number) => .5 - .5 * Math.cos(Math.PI * T.MathUtils.clamp((u - from) / (to - from), 0, 1))
        const draw = swing(.26, .66) - swing(.66, 1)
        left.x += (.03 * Math.sin(held * .5)) * work
        left.y += .008 * Math.sin(u * Math.PI * 2) * work
        // The needle goes in at the hem beside the left fingers, then the thread is drawn well away. Every
        // fifth stitch they stop and run a thumb along the seam.
        const along = Math.floor(held / 1.5) % 5
        // Hand targets are in the body's own space, where the right hand is towards +x.
        // Each stitch a little further along than the last, the hand moving on as the next one starts.
        const on = .085 + .008 * (along + ((along + 1) % 5 - along) * ease((u - .72) / .28))
        const stitch = along === 4 ? a.set(on + .05 * Math.sin(Math.PI * ease(u / .85)), 0, 0) : a.set(on + .13 * draw, .008 + .19 * draw * (1 - .12 * along), .02 * draw)
        right.lerp(stitch.add(left), work)
      }
      if (now.beat === 'inspect') {
        // Pull it taut, then tip it one way and the other to sight along the seam, drawing it closer in turn.
        const taut = .035 * Math.sin(held * 2) * work, tip = .085 * Math.sin(held * 2.4) * work
        left.x -= taut
        right.x += taut
        left.y += tip
        right.y -= tip
        left.z += .05 * Math.max(0, Math.sin(held * 2.4)) * work
        right.z += .05 * Math.max(0, -Math.sin(held * 2.4)) * work
      }
      if (now.beat === 'bite') {
        const tug = ease((held - .8) / .25) * ease((now.hold - held) / .5)
        right.x += .07 * tug
        right.y -= .03 * tug
      }
      if (now.beat === 'rub') right.x += .035 * Math.sin(held * 4) * work, right.y += .02 * Math.cos(held * 4) * work
      if (now.beat === 'smooth') {
        const sweep = .5 - .5 * Math.cos(held * 2.2), d = drinking(t - .8)
        right.x += .09 * sweep * work * (1 - d.reach)
        left.x -= .06 * sweep * work
      }
    })
    const beat = now.beat, sewing = beat.startsWith('sew')
    const before = (sew as Clip).beats[(now.index + (sew as Clip).beats.length - 1) % (sew as Clip).beats.length].name
    const changing = ease(now.t / now.travel)
    self.update(time, dt)
    // A hand coming to take up the work again opens on the way to it.
    const taking = !sewingPinch(before) && sewingPinch(beat) ? .5 : 0
    const hands = { L: change(fingersFor(before, 'L', time), fingersFor(beat, 'L', time), changing, taking), R: change(fingersFor(before, 'R', time), fingersFor(beat, 'R', time), changing, taking) }
    self.shape('L', hands.L)
    self.shape('R', hands.R)
    for (const side of ['L', 'R'] as const) wristAct((sew as Clip).beats, now, self, side, (name, of) => sewingWrists[name]?.[of])
    drink(self, g, cup, saucer, drinking(beat === 'smooth' ? now.t - .8 : 0), .042, .045, hands.R)
    g.updateMatrixWorld(true)
    // The hem and the needle are held in the fingers.
    pinched(self, g, 'L', L)
    pinched(self, g, 'R', R)
    // Held by its hem while stitching, spread between both hands to look over, lying on the bench otherwise.
    // Stitching follows on from looking it over or biting the thread, so the edge is still in the fingers then.
    const holding = beat === 'sew4' ? ease(now.t / now.travel) : sewing || beat === 'bite' || beat === 'inspect' ? 1 : 0
    const spread = beat === 'inspect' ? ease(now.t / now.travel) * ease((now.travel + now.hold - now.t) / .6) : 0
    // The edge from the left fingers towards the right of the work; it goes down with the hands.
    const down = beat === 'rub' ? 1 - ease(now.t / 1) : beat === 'sew4' ? ease(now.t / now.travel) : holding
    edgeA.set(.09, bench + .005, .34).lerp(L, down)
    // While they bite the thread the far end drops, clear of their right forearm.
    const slack = beat === 'bite' ? ease(now.t / now.travel) * ease((now.travel + now.hold - now.t) / .5) : 0
    edgeB.set(-.19, bench + .005, .36).lerp(b.copy(L).add(a.set(-.25 + .17 * slack, -.03 - .16 * slack, .02 + .07 * slack)).lerp(R, spread), down)
    hang(edgeA, edgeB)
    // Counted over the whole loop; the row starts again with the next piece, after the last is smoothed out.
    const clock = time % length
    const sewn = draws.reduce((n, x) => n + Math.floor(Math.max(0, Math.min(x.hold, clock - x.start - x.travel)) / 1.5), 0)
    stitches.forEach((stitch, k) => {
      stitch.visible = k < sewn
      if (!stitch.visible) return
      onCloth(.3 + k * .5, 1, stitch.position)
      onCloth(.3 + k * .5 + .3, 1, to)
      stitch.quaternion.setFromUnitVectors(from.set(1, 0, 0), to.sub(stitch.position).normalize())
      // Proud of both faces.
      stitch.position.y += .002
    })
    needle.mesh.visible = line.mesh.visible = sewing && stitching > .3 || beat === 'bite'
    // The needle stands out of the pinch towards the work, its eye and the thread just behind the fingers.
    b.set(.055, -.012, .012).normalize()
    a.copy(R).addScaledVector(b, .042)
    needle.between(edge.copy(R).addScaledVector(b, -.014), a)
    line.between(edge, b.copy(L).add(a.set(-.006, .002, .004)))
  })
  return g
}

// The free hand lies palm down on the thigh, and turns its palm out to wave.
const waitingWrists: Record<string, Wrist> = {
  watch: flat.L, cough: flat.L, rest: flat.L, knee: flat.L, doze: flat.L,
  greet: [[0, 1, -.1], [-.84, 0, -.54], 1],
}

function waiting() {
  const { g, self, motion, face, run } = living('elder', { top: '#b98a5a' }, wait as Clip)
  const { bones } = self
  // A palm-leaf fan against the heat: worked while watching and resting, lying along the thigh otherwise.
  const h = hands(g, self), mouth = new T.Vector3()
  // A cough goes into a loose fist, the thumb lying along the top of it.
  const coughFist: HandShape = { ...mixShapes(HAND_SHAPES.wrapThin, HAND_SHAPES.rest, .18), thumb: [.75, 0, .35, .45] }
  const fan = palmFan(), chest = new T.Vector3(), thumb = new T.Vector3(), fingers = new T.Vector3()
  const hold = new T.Quaternion(), upright = new T.Quaternion()
  // How their fingers point with the fan on the thigh, being worked, and with that hand over a cough.
  const idle = new T.Vector3(-.75, -.66, 0), working = new T.Vector3(-.75, 0, -.66), covering = new T.Vector3(-.54, .84, 0)
  g.add(fan)
  // Centre the handle between the middle and ring knuckles, with room for the pads.
  const palm = palmOf('R'), across = palm.clone().cross(new T.Vector3(0, 1, 0)).normalize()
  const seat = self.jointsIn('R', 'middle', 'flat')[0].lerp(self.jointsIn('R', 'ring', 'flat')[0], .5)
  seat.addScaledVector(palm, .023)
  seat.y -= .002
  // Leave more room at the leaf end for the thumb.
  const origin = seat.addScaledVector(across, -.008)
  const handle = fanHandle(origin, across)
  // Start with bent fingertips so they hook around the shaft even when the first joint touches early.
  const from: HandShape = {
    index: [.1, .85, .46], middle: [.12, .98, .55], ring: [.14, 1.04, .62], little: [.06, .7, .45],
    thumb: [.7, .3, .1, .1], spread: 0,
  }
  const grip = self.wrap('R', handle, { from, free: 'wrapThin', gap: .001 })
  const loose = self.wrap('R', handle, { from, free: 'wrapThin', gap: .003 })
  const hand = mixShapes(grip, grip, 0)
  function squeeze(finger: 'ring' | 'little', pressure: number) {
    for (let i = 0; i < 3; i++) hand[finger][i] = T.MathUtils.lerp(loose[finger][i], grip[finger][i], pressure)
  }
  // The free hand: lying easy on the thigh, spread to wave, cupping the knee to rub it.
  const lying = mixShapes(HAND_SHAPES.rest, HAND_SHAPES.flat, .45)
  const wave: HandShape = { ...mixShapes(HAND_SHAPES.flat, HAND_SHAPES.rest, .2), spread: .16 }
  const free = (name: string, time: number) => name === 'greet' ? alive(wave, time, 1, .8)
    : name === 'knee' ? alive(HAND_SHAPES.bowl, time, 1, 1.3) : name === 'doze' ? alive(HAND_SHAPES.rest, time, 1, .4) : alive(lying, time, 1, .8)
  const fanning = (beat: string, t: number, travel: number, hold: number) =>
    beat === 'watch' || beat === 'rest' ? ease((t - travel * .6) / .8) * ease((travel + hold - t) / .7) : 0
  run((time, dt) => {
    const now = motion.apply(time, (now, left, right) => {
      const t = now.t, held = t - now.travel, work = ease(held / .4) * ease((now.hold - held) / .4)
      // Model space, where their right hand is towards +x and ahead is -z.
      const fans = fanning(now.beat, t, now.travel, now.hold)
      right.lerp(chest.set(.21 - .03 * Math.sin(t * 8.5), .9 + .015 * Math.sin(t * 8.5), -.3), fans)
      if (now.beat === 'greet') left.x += .07 * Math.sin(held * 9) * work * ease((2.4 - held) / .4)
      if (now.beat === 'knee') left.z += .045 * Math.sin(held * 4) * work
      if (now.beat === 'cough') right.z += .02 * Math.max(0, Math.sin(held * 11)) * work * ease((1.4 - held) / .3)
      if (now.beat === 'lean') right.y += .02 * Math.max(0, Math.sin(held * 8)) * work * ease(Math.sin(held * 1.3) * 3 - 1)
    })
    const beat = now.beat, t = now.t, held = t - now.travel
    const cough = beat === 'cough' ? Math.max(0, Math.sin(held * 11)) * ease((1.4 - held) / .3) * ease(held / .2) : 0
    // A laugh at something on the screen.
    const laugh = beat === 'lean' ? ease((held - 4) / .5) * ease((6.5 - held) / .6) : 0
    const doze = beat === 'doze' ? ease((held - .5) / 3) * ease((now.hold - held) / .35) : 0
    bones.torso.rotateX(.016 * Math.sin(time * 1.4) + .09 * cough + .05 * laugh * Math.sin(time * 12))
    bones.head.rotateX(-.1 * cough - .3 * doze)
    const fans = fanning(beat, t, now.travel, now.hold)
    self.update(time, dt, beat === 'greet' ? .8 : laugh)
    const all = (wait as Clip).beats, before = all[(now.index + all.length - 1) % all.length].name
    // The free hand comes up as a fist for the cough, and stays one until the arm is on its way down.
    const covered = beat === 'cough' ? soft(t / 1.05) : before === 'cough' ? 1 - soft(t / now.travel) : 0
    self.shape('L', change(change(free(before, time), free(beat, time), ease(t / now.travel)), coughFist, covered))
    // The thumb and first two fingers anchor the fan. The outer fingers take up the load in turn.
    const stroke = t * 8.5 - .8
    squeeze('ring', fans * (.75 + .25 * Math.sin(stroke)))
    squeeze('little', fans * (.75 + .25 * Math.sin(stroke - .45)))
    self.shape('R', hand)
    face({ blink: doze > .3 ? doze : 0, ...cough > .1 || laugh > .1 ? { aa: .5 * Math.max(cough, laugh) } : {} })
    // Upright and rocking while it is worked, flat and pointing ahead once the hand is down with it. It stays out to
    // the side while that hand covers a cough, and until the hand has come away.
    const aside = beat === 'cough' ? ease(t / 1) : beat === 'rest' ? 1 - ease(t / 1.2) : 0
    g.updateMatrixWorld(true)
    const raised = ease((g.worldToLocal(bones.handR.localToWorld(fingers.copy(holdOf('R')))).y - .7) / .3)
    const tilt = (1 - Math.max(fans, raised)) * 1.35 + fans * (.15 + .65 * Math.sin(stroke)) * (1 - aside)
    fan.rotation.set(tilt, 0, fans * .25 + aside, 'YXZ')
    wristAct((wait as Clip).beats, now, self, 'L', name => waitingWrists[name])
    if (covered > 0) {
      g.updateMatrixWorld(true)
      g.worldToLocal(bones.head.localToWorld(mouth.set(-.012, .012, -.145)))
      mouth.y -= .008 * cough
      h.place('L', mouth, [-.6, .75, .15], [-.1, -.1, -1], covered)
    }
    // Keep the thumb side of the wrist towards the leaf as the fan rocks.
    thumb.set(0, 1, 0).applyQuaternion(fan.quaternion)
    thumb.set(-thumb.x, thumb.y, -thumb.z)
    fingers.lerpVectors(idle, working, fans).lerp(covering, aside).projectOnPlane(thumb).normalize()
    turnHand(self, 'R', fingers.toArray(), palmRound('R', fingers, thumb).toArray(), 1)
    g.updateMatrixWorld(true)
    // The handle goes where the fist really is: a wrist at its limit takes the fan with it.
    bones.handR.getWorldQuaternion(hold).premultiply(g.getWorldQuaternion(upright).invert())
    thumb.set(0, 1, 0).applyQuaternion(fan.quaternion)
    fan.quaternion.premultiply(upright.setFromUnitVectors(thumb, fingers.copy(across).applyQuaternion(hold)))
    g.worldToLocal(bones.handR.localToWorld(fan.position.copy(origin)))
  })
  return g
}

export const seated: Record<string, () => T.Object3D> = { seamstress, waiting }
