// Two who sit apart from the rest. The seamstress hems by hand: stitch and draw the thread high, hold the work
// up, bite the thread, ease their neck, smooth the seam. The one waiting at the clinic watches the television,
// coughs, leans in, turns to wave when the child on the table looks over (their loop is as long as the
// check-up's), rubs their knee and nods off.
import * as T from 'three'
import { drinking, mug } from '../people/mug'
import { breathe, during, hands, inHand, sip as drink, soft, wristAct, type Wrist } from './hands'
import type { Side } from '../people/skeleton'
import { living } from './live'
import { steel } from './things'
import type { Clip } from '../people/clip'
import sew from './sew-motion.json'
import sewPlan from './sew-plan.json'
import { palmFan } from '../people/palm-fan'
import { HAND_SHAPES, mixShapes } from '../people/hand'
import { POSES, barHold, barPoint, fingering } from './finger-shapes'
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
  // A point on the cloth, a way along the hem (i) and in from it (j).
  const onCloth = (i: number, j: number, out: T.Vector3) => {
    const at = cloth.geometry.getAttribute('position') as T.BufferAttribute, k = Math.min(11, Math.floor(i))
    return out.fromBufferAttribute(at, j * 13 + k).lerp(from.fromBufferAttribute(at, j * 13 + k + 1), i - k)
  }
  const L = new T.Vector3(), R = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3()
  const edgeA = new T.Vector3(), edgeB = new T.Vector3()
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
    const shut = (name: string, right: boolean) => name.startsWith('sew') || name === 'bite' ? right ? .85 : .7 : name === 'inspect' ? .7 : right ? .2 : .15
    const before = (sew as Clip).beats[(now.index + (sew as Clip).beats.length - 1) % (sew as Clip).beats.length].name
    const changing = ease(now.t / now.travel)
    self.close('L', T.MathUtils.lerp(shut(before, false), shut(beat, false), changing))
    self.close('R', T.MathUtils.lerp(shut(before, true), shut(beat, true), changing))
    self.update(time, dt)
    for (const side of ['L', 'R'] as const) wristAct((sew as Clip).beats, now, self, side, (name, of) => sewingWrists[name]?.[of])
    drink(self, g, cup, saucer, drinking(beat === 'smooth' ? now.t - .8 : 0), .042, .045)
    g.updateMatrixWorld(true)
    // The hem and the needle are held in the fingers.
    inHand(self, g, 'L', L, .018)
    inHand(self, g, 'R', R, .018)
    // Held by its hem while stitching, spread between both hands to look over, lying on the bench otherwise.
    // Stitching follows on from looking it over or biting the thread, so the edge is still in the fingers then.
    const holding = beat === 'sew4' ? ease(now.t / now.travel) : sewing || beat === 'bite' || beat === 'inspect' ? 1 : 0
    const spread = beat === 'inspect' ? ease(now.t / now.travel) * ease((now.travel + now.hold - now.t) / .6) : 0
    // The edge from the left fingers towards the right of the work; it goes down with the hands.
    const down = beat === 'rub' ? 1 - ease(now.t / 1) : beat === 'sew4' ? ease(now.t / now.travel) : holding
    edgeA.set(.09, bench + .005, .34).lerp(b.copy(L).add(a.set(.015, -.012, .005)), down)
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
    a.copy(R).add(b.set(.055, -.012, .012))
    needle.between(R, a)
    line.between(a, b.copy(L).add(new T.Vector3(-.035, .004, .012)))
  })
  return g
}

function waiting() {
  const { g, self, motion, face, run } = living('elder', { top: '#b98a5a' }, wait as Clip)
  const { bones } = self
  const h = hands(g, self)
  // A palm-leaf fan against the heat: worked from the wrist while watching and resting, lying along the thigh otherwise.
  const fan = palmFan()
  g.add(fan)
  const fanning = (beat: string, t: number, travel: number, hold: number) =>
    beat === 'watch' || beat === 'rest' ? during(t, travel * .6, travel + hold, .9) : 0
  const v = () => new T.Vector3()
  const lapL = v(), lapR = v(), kneeL = v(), mouth = v(), point = v(), ahead = v(), along = v(), flat = v(), side = v(), q = v(), grip = v()
  const basis = new T.Matrix4(), thumb = new T.Vector3(0, 0, -1)
  const fingers = fingering(self)
  // The fan's handle in the right fist, and the fingers closed on it however it leans.
  const inFist = barPoint(self, 'R', .009, h.palm('R')), holdFan = barHold(self, 'R', h.palm('R'))
  const low = new T.Vector3(), high = new T.Vector3()
  // A cough goes into a loose fist, the thumb lying along the top of it.
  const coughFist = mixShapes(HAND_SHAPES.wrapThin, HAND_SHAPES.rest, .18)
  coughFist.thumb = [.75, 0, .35, .45]
  // The top of a thigh, a way from hip to knee.
  const thigh = (s: 'L' | 'R', way: number, out: T.Vector3) => {
    g.worldToLocal(bones[`hip${s}`].getWorldPosition(out))
    g.worldToLocal(bones[`knee${s}`].getWorldPosition(q))
    out.lerp(q, way).y += .066
    return out
  }
  run((time, dt) => {
    const now = motion.apply(time, () => breathe(self, time, 1.25, 1.4))
    const { beat, t, travel, hold } = now, stop = travel + hold, held = t - travel
    const is = (name: string) => beat === name
    const fans = fanning(beat, t, travel, hold)
    const cough = is('cough') ? Math.max(0, Math.sin(held * 11)) * soft((1.4 - held) / .5) * soft(held / .3) : 0
    // A laugh at something on the screen.
    const laugh = is('lean') ? soft((held - 4) / .7) * soft((6.7 - held) / .8) : 0
    const doze = is('doze') ? soft((held - .5) / 3) * soft((hold - held) / .5) : 0
    bones.torso.rotateX(.09 * cough + .03 * laugh * Math.sin(time * 12))
    bones.head.rotateX(-.1 * cough - .26 * doze - .05 * laugh * Math.sin(time * 12 - .6))
    g.updateMatrixWorld(true)

    // Hands rest on the thighs; in a doze they slide together into the lap.
    const together = is('doze') ? soft(t / (travel + 1)) * soft((stop - t) / 1) : 0
    thigh('L', .62 - .24 * together, lapL).x -= .05 * together
    thigh('R', .55 - .2 * together, lapR).x += .03 * together
    const restL = is('greet') ? 1 - soft(t / (travel * .8)) + soft((t - stop + 1.4) / 1.4) : is('cough') ? 1 - soft(t / 1) + soft((t - stop + .9) / .9) : is('knee') ? 1 - soft(t / travel) + soft((t - stop + 1) / 1) : 1
    h.place('L', lapL, [.15 + .25 * together, -.2, 1], [-.05, -1, .15], Math.min(1, restL))
    // The hand with the fan rests on the right thigh, thumb up, the leaf pointing ahead and up.
    lapR.y += .012
    h.place('R', lapR, [.15, -.15, 1], [1, .15, -.1], 1)

    // Fanning: the hand comes up before the chest and rocks from the wrist, the elbow almost still.
    const stroke = Math.sin(t * 8.2 + .35 * Math.sin(t * 1.1))
    g.worldToLocal(bones.torso.getWorldPosition(point))
    point.add(q.set(-.2, .2 + .006 * stroke, .25 + .008 * stroke))
    h.place('R', point, [1, .05, .25 + .1 * stroke], [.1, .12 + .55 * stroke, -1], fans)

    // The cough goes into the free fist.
    const covered = is('cough') ? during(t, 0, stop, 1.05, .95) : 0
    if (covered > 0) {
      g.worldToLocal(bones.head.localToWorld(mouth.set(-.012, .012, -.145)))
      mouth.y -= .008 * cough
      h.place('L', mouth, [-.6, .75, .15], [-.1, -.1, -1], covered)
    }
    // A wave to the child, from the wrist.
    const wave = is('greet') ? during(t, .25, stop - .7, 1, 1) : 0
    if (wave > 0) {
      bones.torso.getWorldDirection(ahead).negate().applyQuaternion(g.getWorldQuaternion(new T.Quaternion()).invert())
      const rock = .45 * Math.sin(held * 7) * during(held, .1, 2.4, .5)
      side.set(ahead.z, 0, -ahead.x)
      h.place('L', null, [side.x * rock, 1, side.z * rock], [ahead.x, .05, ahead.z], wave)
    }
    // Rubbing a sore knee, round and round.
    const rub = is('knee') ? during(t, .1, stop, travel, 1) : 0
    if (rub > 0) {
      thigh('L', .98, kneeL)
      kneeL.x += .022 * Math.cos(held * 3.6)
      kneeL.z += .032 * Math.sin(held * 3.6)
      h.place('L', kneeL, [.3, -.4, .85], [-.05, -1, -.35], rub)
    }
    // The free hand: a fist to cough into, open and rippling to wave, cupped over the sore knee.
    const L = covered > .3 ? coughFist : wave > .3 ? mixShapes(POSES.wave, POSES.laid, .5 + .5 * Math.sin(held * 7 - 1))
      : rub > .3 ? mixShapes(POSES.cupped, POSES.laid, .5 + .5 * Math.sin(held * 3.6)) : POSES.loose
    fingers('L', L, time, dt, L === POSES.loose ? 1 : 0, 8)
    self.update(time, dt, is('greet') ? .8 * wave : laugh)
    face({ blink: doze > .3 ? doze : 0, ...cough > .1 || laugh > .1 ? { aa: .5 * Math.max(cough, laugh) } : {} })
    g.updateMatrixWorld(true)

    // The handle runs through the fist and out past the thumb.
    h.inHand('R', inFist, grip)
    // At rest the handle lies slantwise across the palm, so the leaf leans forward.
    h.dirInHand('R', thumb, along)
    along.lerp(q.set(-.3, .55, .78).normalize(), 1 - fans).normalize()
    h.dirInHand('R', h.palm('R'), flat)
    flat.addScaledVector(along, -flat.dot(along)).normalize()
    fan.quaternion.setFromRotationMatrix(basis.makeBasis(side.crossVectors(along, flat), along, flat))
    fan.position.copy(grip).addScaledVector(along, -.012)
    fan.updateMatrix()
    // The handle runs from 4 cm below the fan's foot to 8 cm above it.
    bones.handR.updateWorldMatrix(true, false)
    bones.handR.worldToLocal(g.localToWorld(low.set(0, -.04, 0).applyMatrix4(fan.matrix)))
    bones.handR.worldToLocal(g.localToWorld(high.set(0, .08, 0).applyMatrix4(fan.matrix)))
    fingers('R', holdFan(low, high, .0092), time, dt, 0, 20)
  })
  return g
}

export const seated: Record<string, () => T.Object3D> = { seamstress, waiting }
