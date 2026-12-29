// The dumpling works. Each pincher takes a wrapper, scoops filling, pinches it shut and sets it on the board,
// stopping to talk, stretch and look up; one kneads at the counter. Each body comes from a
// clip (tools/motion/gestures.py); the hands' round of work is laid over it here.
import * as T from 'three'
import { bakedBun, bunClearance } from '../../household/drawn-rooms/baked-bun'
import { living } from './live'
import { dough, wood } from './things'
import { lookAt, type Clip } from '../people/clip'
import { handTurn, holdOf, palmOf } from '../people/pose'
import { HAND_SHAPES, alive, change, idle, mixShapes, opened, pinch, pinched, type HandShape } from './fingers'
import { ease, handAct, holdAt, inHand, newHold, placeHand, set, type Act, type HandKey, type Hold, type Vec } from './hands'
import type { Side } from '../people/skeleton'
import type { PersonName } from '../people'
import pinchL from './pinch-l-motion.json'
import pinchR from './pinch-r-motion.json'
import cook from './cook-motion.json'
import pack from './pack-motion.json'

const meat = new T.MeshStandardMaterial({ color: '#b9625c', roughness: .7 })

const ball = (r: number, material: T.Material, flat = 1) => {
  const m = new T.Mesh(new T.SphereGeometry(r, 10, 8), material)
  m.scale.y = flat
  return m
}

// Hand shapes at given seconds of a round, each eased into the next.
type Shapes = [number, HandShape][]
const shapeAt = (keys: Shapes, t: number) => {
  let i = 0
  while (i < keys.length - 2 && t >= keys[i + 1][0]) i++
  const [t0, a] = keys[i], [t1, b] = keys[i + 1]
  return mixShapes(a, b, ease((t - t0) / (t1 - t0)))
}
const talkingHand: HandShape = { ...mixShapes(HAND_SHAPES.rest, HAND_SHAPES.flat, .65), spread: .14 }
const easy = mixShapes(HAND_SHAPES.rest, HAND_SHAPES.flat, .45)
// Fingers laid out to carry a wrapper, and hooked over the edge of the dough.
const carrying = mixShapes(HAND_SHAPES.flat, HAND_SHAPES.flatCarry, .7)
const hooked: HandShape = { ...mixShapes(HAND_SHAPES.wrapThick, HAND_SHAPES.wrapThick, 0), index: [.45, .95, .6], middle: [.5, 1, .65], ring: [.55, 1.05, .65], little: [.6, 1.1, .7] }

// Everyone at the benches, so that two side by side can find each other. Which stretch of bench each is on also
// sets when they run their part of the loop.
const benches: { g: T.Object3D, head: T.Object3D }[] = []
const stretchOf = (x: number) => Math.max(0, Math.floor((x - 2.5) / 1.1))

// What each seat has within reach, in the sitter's own space (their right hand is at -x): the top of the filling,
// the top of the stack of wrappers, where finished dumplings are set down, and how much higher than usual they
// hold the work. The seats differ: some share the room's big bowl and one has only a tray across the knees.
type Place = { bowl: Vec, shared?: boolean, stack: Vec, done: Vec[], lift: number, tray?: number }
const row = (from: number, to: number, y: number, z: number): Vec[] =>
  Array.from({ length: 5 }, (_, i) => [from + (to - from) * i / 4, y, z] as const)
const table = .697
const places: [number, number, Place][] = [
  [3.37, .42, { bowl: [-.11, .832, .36], shared: true, stack: [.04, table + .024, .275], lift: .035,
    done: [[.05, .712, .355], [.05, .712, .41], [.05, .712, .465], [0, .712, .48]] }],
  [4.54, .42, { bowl: [.02, .832, .35], shared: true, stack: [.15, table + .024, .275], lift: .045,
    done: [[-.17, table, .29], [-.115, table, .29], [-.17, .712, .345], [-.17, .712, .4]] }],
  [3.97, .42, { bowl: [-.135, table + .036, .29], stack: [.19, table + .024, .29], done: row(-.065, .105, table, .288), lift: 0 }],
  [5.05, 2.65, { bowl: [-.12, table + .036, .29], stack: [.19, table + .024, .29], done: row(-.05, .11, table, .288), lift: 0 }],
  [5.7, 4.05, { bowl: [-.14, .598, .3], stack: [.14, .586, .3], done: row(-.065, .065, .562, .305), lift: -.05, tray: .562 }],
]
const usual: Place = { bowl: [-.19, table + .036, .29], stack: [.19, table + .024, .29], done: row(-.1, .1, table, .288), lift: 0 }

const ROUND = 3.6
const wrapperSkin = new T.MeshStandardMaterial({ color: '#e9dfc2', roughness: .92, side: T.DoubleSide })
const bamboo = new T.MeshStandardMaterial({ color: '#b8955a', roughness: .55 })
const enamelBowl = new T.MeshStandardMaterial({ color: '#dfe4e0', roughness: .3, side: T.DoubleSide })

// A pinched dumpling: a plump half moon with its crimped seam standing along the top.
function dumpling() {
  const g = new T.Group()
  const body = ball(.027, dough)
  body.scale.set(1.3, .72, .86)
  g.add(body)
  for (let i = -2; i <= 2; i++) {
    const fold = ball(.0085, dough)
    fold.scale.set(1.1, 1.25, .5)
    fold.position.set(i * .012, .0185 - .0022 * i * i, i % 2 ? .0015 : -.0015)
    fold.rotation.y = i * .28
    g.add(fold)
  }
  return g
}

// pace and offset keep neighbours from working as one.
function pincher(who: PersonName, top: string, clip: Clip, pace: number, offset: number) {
  return () => {
    const { g, self, motion, face, run } = living(who, { top }, clip)
    const { bones } = self
    const me = { g, head: bones.head }
    benches.push(me)
    const other = new T.Vector3(), mine = new T.Vector3()
    // The wrapper in two halves, so that it can be folded over the filling.
    const wrapper = new T.Group()
    const halves = [0, Math.PI].map(from => new T.Mesh(new T.CircleGeometry(.044, 14, from, Math.PI).rotateX(-Math.PI / 2), wrapperSkin))
    wrapper.add(...halves)
    const filling = ball(.017, meat, .6), parcel = dumpling()
    // A flat bamboo spreader, its working end down -y.
    const spreader = new T.Group()
    const blade = new T.Mesh(new T.BoxGeometry(.012, .155, .0035), bamboo)
    blade.position.y = -.043
    const tipEnd = new T.Mesh(new T.CylinderGeometry(.008, .008, .0035, 10).rotateX(Math.PI / 2), bamboo)
    tipEnd.position.y = -.12
    spreader.add(blade, tipEnd)
    const bowl = new T.Group()
    const wall = new T.Mesh(new T.CylinderGeometry(.052, .036, .042, 18, 1, true), enamelBowl)
    wall.position.y = .021
    const base = new T.Mesh(new T.CircleGeometry(.036, 18).rotateX(-Math.PI / 2), enamelBowl)
    base.position.y = .003
    const heap = ball(.044, meat, .36)
    heap.position.y = .022
    bowl.add(wall, base, heap)
    const stack = new T.Group()
    for (let i = 0; i < 8; i++) {
      const sheet = new T.Mesh(new T.CylinderGeometry(.044, .044, .0026, 14), i % 2 ? dough : wrapperSkin)
      sheet.position.set(.0016 * Math.sin(i * 2.1), -.0225 + i * .003, .0016 * Math.cos(i * 3.7))
      stack.add(sheet)
    }
    const tray = new T.Mesh(new T.BoxGeometry(.4, .012, .17), wood)
    const done = Array.from({ length: 5 }, dumpling)
    g.add(wrapper, filling, parcel, spreader, bowl, stack, tray, ...done)

    let place = usual, laid = ''
    let right: HandKey[] = [], left: HandKey[] = []
    const rest = { at: new T.Vector3(), turn: new T.Quaternion() }
    const spreadTilt = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, -1, 0), palmOf('R').multiplyScalar(.6).add(new T.Vector3(0, -.8, 0)).normalize())
    // The stem is pinched like a spoon's, between the thumb and the first two fingers.
    const stem = pinch(self, 'R', .019, true)
    const nipAt = self.jointsIn('R', 'thumb', stem)[3].clone().lerp(self.jointsIn('R', 'index', stem)[3], .5)
    const reachOfTip = new T.Vector3(0, -.12, 0).applyQuaternion(spreadTilt).add(nipAt)
    // Lay out the seat once the piece has been stood in its room.
    function layOut() {
      const at = g.position.x.toFixed(2) + ',' + g.position.z.toFixed(2)
      if (at === laid) return
      laid = at
      place = places.find(([x, z]) => Math.abs(g.position.x - x) < .05 && Math.abs(g.position.z - z) < .05)?.[2] ?? usual
      const model = ([x, y, z]: Vec, dx = 0, dy = 0, dz = 0): Vec => [-x + dx, y + dy, -z + dz]
      const B = place.bowl, S = place.stack, up = place.lift
      // Where the spreader's end has to be, turned into where the right hand's hollow has to be.
      const byTip = (tip: Vec, f: Vec, p: Vec): Vec => {
        const turn = handTurn('R', new T.Vector3(...f), new T.Vector3(...p))
        const v = reachOfTip.clone().sub(holdOf('R')).applyQuaternion(turn)
        return [tip[0] - v.x, tip[1] - v.y, tip[2] - v.z]
      }
      const scoopF: Vec = [-.35, -.45, -.82], scoopP: Vec = [-.8, -.55, .2], smearF: Vec = [-.72, -.25, -.64], smearP: Vec = [-.35, -.9, .2]
      const wrapperAt: Vec = [-.04, .845 + up, -.295]
      const pinchR: Vec = [.027, .866 + up, -.3], pinchL: Vec = [-.027, .862 + up, -.3]
      const slot = place.done[0]
      const inBowl = byTip(model(B, 0, .004), scoopF, scoopP)
      right = [
        [0, inBowl, scoopF, scoopP, .75],
        [.35, byTip(model(B, -.014, -.01, -.008), scoopF, scoopP), scoopF, scoopP, .8],
        [.7, byTip(model(B, -.02, .045, .012), scoopF, scoopP), scoopF, scoopP, .8],
        [1.15, byTip([wrapperAt[0] + .016, wrapperAt[1] + .022, wrapperAt[2] + .004], smearF, smearP), smearF, smearP, .75],
        [1.45, byTip([wrapperAt[0] - .012, wrapperAt[1] + .016, wrapperAt[2] - .006], smearF, smearP), smearF, smearP, .75],
        [1.8, inBowl, scoopF, scoopP, .75],
        [2.12, pinchR, [-.4, .62, -.68], [-.9, .1, .42], .62],
        [2.7, pinchR, [-.4, .62, -.68], [-.9, .1, .42], .74],
        [3.1, model(slot, 0, .032, -.004), [-.3, -.5, -.81], [-.6, -.8, 0], .5],
        [ROUND, inBowl, scoopF, scoopP, .75],
      ]
      const onStack = model(S, 0, .022)
      left = [
        [0, onStack, [.3, -.35, -.89], [.15, -1, 0], .22],
        [.24, model(S, 0, .006), [.3, -.4, -.87], [.15, -1, 0], .5],
        [.85, wrapperAt, [.8, .06, -.6], [.12, 1, .22], .24],
        [1.8, wrapperAt, [.8, .06, -.6], [.12, 1, .22], .24],
        [2.12, pinchL, [.4, .62, -.68], [.9, .1, .42], .62],
        [2.7, pinchL, [.4, .62, -.68], [.9, .1, .42], .74],
        [3.15, [-.11, .83 + up, -.29], [.55, -.1, -.83], [.6, -.7, .2], .22],
        [ROUND, onStack, [.3, -.35, -.89], [.15, -1, 0], .22],
      ]
      rest.turn.copy(handTurn('R', new T.Vector3(...scoopF), new T.Vector3(...scoopP)))
      // g's space faces the other way from the model's.
      rest.at.copy(nipAt).sub(holdOf('R')).applyQuaternion(handTurn('R', new T.Vector3(...scoopF), new T.Vector3(...scoopP))).add(new T.Vector3(...inBowl))
      rest.at.set(-rest.at.x, rest.at.y, -rest.at.z)
      rest.turn.premultiply(new T.Quaternion(0, 1, 0, 0)).multiply(spreadTilt)
      bowl.visible = !place.shared
      bowl.position.set(B[0], B[1] - .036, B[2])
      stack.position.set(S[0], S[1], S[2])
      tray.visible = place.tray !== undefined
      tray.position.set(0, (place.tray ?? 0) - .0075, .31)
    }

    // The two pinches that seal a dumpling, and the one that peels a wrapper off the stack.
    const sealR = pinch(self, 'R', .016, true), sealL = pinch(self, 'L', .016, true), peel = pinch(self, 'L', .009)
    const rightShapes: Shapes = [[0, stem], [1.62, stem], [1.86, opened(sealR)], [2.12, sealR], [2.95, sealR], [3.18, opened(sealR)], [3.45, stem], [ROUND, stem]]
    const leftShapes: Shapes = [[0, peel], [.3, peel], [.62, carrying], [1.8, carrying], [1.98, opened(sealL)], [2.12, sealL], [2.7, sealL], [2.95, opened(sealL)], [3.35, opened(peel)], [ROUND, peel]]
    const holdR = newHold(), holdL = newHold()
    const L = new T.Vector3(), R = new T.Vector3(), tip = new T.Vector3(), mid = new T.Vector3(), put = new T.Vector3()
    const q = new T.Quaternion(), upright = new T.Quaternion(), yUp = new T.Vector3(0, 1, 0), normal = new T.Vector3()
    // Seconds of work in each beat of the loop, and how many dumplings that makes.
    // A round is never hurried: a short spell has fewer of them, and the hands rest a moment after the last.
    const made = clip.beats.map(x => x.name.startsWith('work') ? Math.max(1, Math.floor((x.hold - .4) * pace / ROUND)) : 0)
    const perLoop = made.reduce((a, b) => a + b, 0)
    // The head follows the hands: down to the stack, over to the bowl, back to the pinch.
    const gaze: [number, number][] = [[0, .13], [.3, .1], [.55, -.15], [1.05, -.02], [1.55, -.1], [2.15, 0], [2.95, .02], [3.2, .05], [ROUND, .13]]
    run((clock, dt) => {
      layOut()
      // Each pair along the benches runs its own part of the loop, so they do not all stretch at once.
      const time = clock + 17 * stretchOf(g.position.x)
      const now = motion.apply(time)
      const beat = now.beat, t = now.t
      let working = 0, u = 0
      let total = Math.floor(time / motion.duration) * perLoop + made.slice(0, now.index).reduce((a, b) => a + b, 0) + done.length
      if (made[now.index]) {
        const n = made[now.index], length = Math.min(4.4, (now.hold - .4) / n), held = T.MathUtils.clamp(t - now.travel, 0, length * n - .001)
        working = ease((t - now.travel + .6) / .6) * ease((now.travel + now.hold - t) / .4)
        const round = Math.floor(held / length)
        u = t >= now.travel + length * n ? ROUND : (held - round * length) / length * ROUND
        total += u >= 3.1 ? round + 1 : round
      }
      // The one who shares this stretch of bench.
      const mate = benches.find(x => x !== me && x.g.parent === g.parent && stretchOf(x.g.position.x) === stretchOf(g.position.x) && x.g.position.distanceTo(g.position) < .8)
      // They take it in turns to speak.
      const first = !mate || g.position.x < mate.g.position.x
      const talking = beat === 'chat' && t > (first ? 1.4 : 3.1) && t < (first ? 2.9 : 4.6)
      const turned = beat === 'chat' && mate ? ease((t - .4) / .8) * ease((5.5 - t) / .7) : 0
      if (turned) {
        mate!.head.getWorldPosition(other)
        const way = Math.sign(self.model.worldToLocal(mine.copy(other)).x)
        bones.torso.rotateY(-.22 * way * turned)
      }
      bones.torso.rotateX(.014 * Math.sin(time * 1.7 + offset))
      if (beat === 'chat' && !talking) bones.head.rotateX(-.08 * Math.max(0, Math.sin(t * 4.6)))
      if (working) {
        let i = 0
        while (i < gaze.length - 2 && u >= gaze[i + 1][0]) i++
        const [a, from] = gaze[i], [b, to] = gaze[i + 1]
        bones.head.rotateY((from + (to - from) * ease((u - a) / (b - a))) * working)
        // The shoulders go a little way with the reach.
        bones.torso.rotateY((from + (to - from) * ease((u - a) / (b - a))) * .25 * working)
      }
      // How hard the seam is being squeezed.
      let squeezing = 0
      if (working) {
        holdAt(left, u, holdL)
        holdAt(right, u, holdR)
        // Small rubs spreading the filling, and three squeezes along the seam.
        const smear = ease((u - 1.1) / .1) * ease((1.5 - u) / .1)
        holdR.at.x += .006 * Math.sin((u - 1.1) * 40) * smear
        const squeeze = u > 2.15 && u < 2.7 ? Math.max(0, Math.sin((u - 2.15) / .55 * Math.PI * 3)) : 0
        squeezing = squeeze
        holdL.at.x += .007 * squeeze
        holdR.at.x -= .007 * squeeze
        // Set down where the next one goes.
        const s = place.done[total % place.done.length], home = place.done[0]
        const down = ease((u - 2.72) / .36) * ease((ROUND - u) / .5)
        const slotted = u >= 3.1 ? place.done[(total - 1) % place.done.length] : s
        holdR.at.x += (home[0] - slotted[0]) * down
        holdR.at.y += (slotted[1] - home[1]) * down
        holdR.at.z += (home[2] - slotted[2]) * down
        placeHand(self, 'L', holdL, working, .45)
        placeHand(self, 'R', holdR, working, .45)
      }
      self.update(time, dt, beat === 'chat' ? .55 : .1)
      for (const side of ['L', 'R'] as const) {
        const phase = offset * 3 + (side === 'L' ? 2 : 0)
        let shape = talking || beat === 'chat' && turned > .5 ? alive(talkingHand, time * 2.4, phase, 2.2) : alive(easy, time, phase)
        if (working) {
          let work = shapeAt(side === 'L' ? leftShapes : rightShapes, u)
          // The ends close a little further with each squeeze.
          if (squeezing) work = mixShapes(work, pinch(self, side, .01, true), squeezing)
          shape = change(shape, work, working)
        }
        self.shape(side, shape)
      }
      if (turned) {
        self.model.updateMatrixWorld(true)
        lookAt(self, other, turned)
      }
      if (talking) face({ aa: .3 * Math.max(0, Math.sin(time * 10)) * ease(Math.sin(time * 2.3) + .9), pp: .2 * Math.max(0, Math.sin(time * 7)) })
      g.updateMatrixWorld(true)
      const on = working > .98

      // The spreader: in the hand while it scoops and spreads, leaning in the bowl otherwise.
      if (on && (u < 1.8 || u > 3.45)) {
        pinched(self, g, 'R', spreader.position)
        bones.handR.getWorldQuaternion(spreader.quaternion)
        spreader.quaternion.premultiply(g.getWorldQuaternion(upright).invert()).multiply(spreadTilt)
      } else {
        spreader.position.copy(rest.at)
        spreader.quaternion.copy(rest.turn)
      }
      spreader.updateMatrix()
      tip.set(0, -.12, 0).applyMatrix4(spreader.matrix)

      inHand(self, g, 'L', L, 0, .018)
      inHand(self, g, 'R', R, 0, .004)
      mid.lerpVectors(L, R, .5).y += .012
      // On the left palm from the stack to the pinch, then between both hands.
      wrapper.visible = working > .5 && u > .22 && u < 2.55
      wrapper.position.copy(L)
      bones.handL.getWorldQuaternion(q).premultiply(g.getWorldQuaternion(upright).invert())
      normal.copy(palmOf('L')).applyQuaternion(q)
      if (u < .5) normal.set(0, 1, 0)
      wrapper.quaternion.setFromUnitVectors(yUp, normal)
      const met = ease((u - 1.82) / .3)
      wrapper.position.lerp(mid, met)
      wrapper.quaternion.slerp(q.identity(), met)
      // Once between the fingers it hangs from them by its seam.
      pinched(self, g, 'L', put)
      pinched(self, g, 'R', mine)
      put.lerp(mine, .5).y -= .03
      const gathered = ease((u - 1.98) / .2)
      wrapper.position.lerp(put, gathered)
      mid.lerp(put, gathered)
      const fold = ease((u - 2.08) / .42) * 1.42
      halves[0].rotation.x = fold
      halves[1].rotation.x = -fold

      filling.visible = working > .5 && u > .42 && u < 2.3
      filling.position.copy(tip)
      // Left behind on the wrapper as the spreader draws across it.
      if (u > 1.2) filling.position.lerp(put.copy(wrapper.position).setY(wrapper.position.y + .007), ease((u - 1.2) / .2))
      filling.scale.setScalar(1)
      filling.scale.y = .6

      parcel.visible = working > .5 && u >= 2.55 && u < 3.1
      parcel.position.copy(mid)
      pinched(self, g, 'R', put).y -= .018
      parcel.position.lerp(put, ease((u - 2.7) / .15))
      const slot = place.done[total % place.done.length]
      parcel.position.lerp(put.set(slot[0], slot[1] + .018, slot[2]), ease((u - 2.98) / .12))

      // Set down in a row, the oldest making room for the next.
      done.forEach((d, i) => {
        const n = place.done.length, last = total - 1 - ((total - 1 - i) % n + n) % n
        d.visible = i < n && last >= 0 && !(working > .5 && u > 2 && u < 3.1 && i === total % n)
        const spot = place.done[i % n]
        d.position.set(spot[0], spot[1] + .018, spot[2])
        d.rotation.y = .5 * Math.sin(last * 2.7)
      })
    })
    return g
  }
}

// Kneading with the heels of the hands, folding the far edge back, dusting the board, at their own floured bench.
const BENCH = .915
function bench() {
  const g = new T.Group()
  const top = new T.Mesh(new T.BoxGeometry(.54, .032, .34), wood)
  top.position.set(0, BENCH - .018, .43)
  const board = new T.Mesh(new T.BoxGeometry(.48, .004, .29), dough)
  board.position.set(0, BENCH - .0005, .43)
  g.add(top, board)
  for (const x of [-.235, .235]) for (const z of [.29, .57]) {
    const leg = new T.Mesh(new T.BoxGeometry(.032, BENCH - .03, .032), wood)
    leg.position.set(x, (BENCH - .03) / 2, z)
    g.add(leg)
  }
  return g
}

function kneader() {
  const { g, self, motion, face, run } = living('barber', { top: '#c2a25c' }, cook as Clip)
  const lump = ball(.075, dough, .55), flour = Array.from({ length: 14 }, () => ball(.004, dough))
  const pin = new T.Mesh(new T.CylinderGeometry(.016, .016, .34, 10).rotateZ(Math.PI / 2), wood)
  g.add(bench(), lump, pin, ...flour)
  pin.position.set(-.02, BENCH + .018, .555)
  const L = new T.Vector3(), R = new T.Vector3(), brow = new T.Vector3()
  const holds = { L: newHold(), R: newHold() }
  // One stroke of kneading: out and down on the heel of the hand, back and up with the fingers hooked.
  const stroke = (held: number, offset: number) => {
    const u = held * 2.6 + offset
    return { push: .5 - .5 * Math.cos(u), back: Math.max(0, -Math.sin(u)) }
  }
  // The lump's top stands this high.
  let height = .082
  const onDough = (side: Side, held: number, offset: number, out: Hold) => {
    const x = side === 'L' ? -1 : 1, { push, back } = stroke(held, offset)
    set(out, [x * (.052 - .008 * push), BENCH + height + .024 - .022 * push + .016 * back, -.345 - .085 * push],
      [-x * .22, -.3 - .25 * back, -.93], [-x * .18, -1, .12], .16 + .42 * back)
  }
  const resting = (side: Side, out: Hold) => {
    const x = side === 'L' ? -1 : 1
    set(out, [x * .15, BENCH + .022, -.31], [-x * .3, -.08, -.95], [0, -1, .05], .14)
  }
  // The fingers: flat on the push and hooked on the way back, hooked over the edge to fold, rubbing flour out of a
  // pinch, and loose otherwise.
  const fingersFor = (name: string, side: Side, held: number, time: number): HandShape => {
    const phase = side === 'L' ? 2 : 0
    if (name.startsWith('knead') || name === 'dust' && side === 'L') {
      const back = name === 'dust' ? 0 : stroke(held, side === 'L' ? 0 : 1.9).back
      return mixShapes(carrying, hooked, .15 + .7 * back)
    }
    if (name === 'fold') return mixShapes(carrying, hooked, .55 + .45 * Math.sin(Math.PI * ease(((held % 1) - .25) / .45)))
    if (name === 'dust') return mixShapes(pinch(self, 'R', .014, true), easy, .25 + .25 * Math.sin(held * 17))
    if (name === 'brow' && side === 'R') return alive(HAND_SHAPES.rest, time, phase)
    return alive(easy, time, phase)
  }
  const act: Act = (beat, side, held, hold, out) => {
    const x = side === 'L' ? -1 : 1
    if (beat.startsWith('knead')) onDough(side, Math.min(held, hold), side === 'L' ? 0 : 1.9, out)
    else if (beat === 'fold') {
      // Take the far edge in the fingers and bring it over, twice.
      const u = (held % 1) , over = ease((u - .25) / .45) * (1 - ease((u - .78) / .22))
      set(out, [x * .062, BENCH + .06 + .06 * Math.sin(Math.PI * over), -.43 + .09 * over],
        [-x * .15, -.62 + .5 * over, -.77], [-x * .25, -.85, .45 * over], .62 - .25 * over)
    } else if (beat === 'dust') {
      if (side === 'L') onDough(side, 0, 0, out)
      else {
        // A pinch of flour scattered in three short throws, the fingers rubbing it out.
        const throws = ease(held / .4) * ease((hold - held) / .4), swing = Math.sin(held * 5.2) * throws
        set(out, [.14 - .12 * ease(held / hold) + .03 * swing, 1.085 + .012 * Math.abs(swing), -.37 - .02 * swing],
          [-.45, -.25, -.86], [-.35, -.93, .1], .55 + .12 * Math.sin(held * 17))
      }
    } else if (beat === 'brow') {
      if (side === 'L') resting(side, out)
      else {
        // The back of the wrist drawn across the forehead, the floury fingers kept clear.
        const across = ease((held - .25) / .9)
        self.model.worldToLocal(self.bones.head.localToWorld(brow.set(.075 - .13 * across, .085 + .012 * Math.sin(Math.PI * across), -.15)))
        set(out, [brow.x + .03, brow.y - .025, brow.z - .02], [-.82, .5, .24], [-.1, -.35, -.93], .3)
      }
    } else resting(side, out)
    return 1
  }
  run((time, dt) => {
    const now = motion.apply(time)
    const held = now.t - now.travel
    const kneading = now.beat.startsWith('knead') ? ease(held / .6) * ease((now.hold - held) / .6) : 0
    // Their weight goes into each push.
    const lead = stroke(Math.max(0, held), 0).push, other = stroke(Math.max(0, held), 1.9).push
    self.bones.torso.rotateX(-.075 * (lead + other - 1) * kneading + .012 * Math.sin(time * 1.6))
    self.bones.torso.rotateY(.045 * (lead - other) * kneading)
    const squash = (lead + other) / 2 * kneading
    height = .082 - .02 * squash
    for (const side of ['L', 'R'] as const) {
      const weight = handAct(cook.beats, now, side, act, holds[side])
      placeHand(self, side, holds[side], weight, .7)
    }
    self.update(time, dt, now.beat === 'look' ? .5 : 0)
    const earlier = cook.beats[(now.index + cook.beats.length - 1) % cook.beats.length]
    for (const side of ['L', 'R'] as const)
      self.shape(side, change(fingersFor(earlier.name, side, earlier.hold, time), fingersFor(now.beat, side, Math.max(0, held), time), ease(now.t / now.travel)))
    if (now.beat === 'look' && now.t > now.travel) face({ aa: .25 * Math.max(0, Math.sin(time * 10)) * ease(Math.sin(time * 2.3) + .9) })
    g.updateMatrixWorld(true)
    inHand(self, g, 'R', R, .05)
    lump.scale.set(1 + .18 * squash, height / .15, 1 + .34 * squash)
    lump.position.set(0, BENCH + height / 2, .385 + .035 * squash)
    flour.forEach((f, i) => {
      const u = (time * 1.4 + i / flour.length) % 1
      f.visible = now.beat === 'dust' && held > .4 && held < now.hold - .3
      f.position.set(R.x + Math.sin(i * 2.4) * .06 * u, Math.max(BENCH + .004, R.y - .02 - .24 * u * u), R.z + Math.cos(i * 1.7) * .06 * u)
    })
  })
  return g
}

// The one standing at the packing table takes a bun from the loose ones at their right hand, turns it over to
// look at its glaze and lays it in the crate (pack-plan.json is their body).
const cap = new T.MeshStandardMaterial({ color: '#e4e0d2', roughness: .85 })
function packer() {
  const { g, self, motion, run } = living('porter', { top: '#e2ded0', bottom: '#9a3a44' }, pack as Clip)
  const held = bakedBun(), laid = bakedBun()
  // The crown faces into the palm when the hand comes down over the bun.
  const grip = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), palmOf('R').negate())
  const hat = new T.Group()
  const crown = new T.Mesh(new T.SphereGeometry(.098, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), cap)
  crown.scale.set(1, .72, 1.08)
  const peak = new T.Mesh(new T.CylinderGeometry(.075, .075, .008, 20, 1, false, -Math.PI / 2, Math.PI), cap)
  peak.position.set(0, .006, .062)
  hat.add(crown, peak)
  // Where it is laid, on top of those in the crate.
  laid.position.set(.045, .895, .47)
  g.add(held, laid, hat)
  const holds = { L: newHold(), R: newHold() }
  const top = new T.Vector3(), turn = new T.Quaternion(), upright = new T.Quaternion(), a = new T.Vector3()
  // The fingers round a bun: open coming down on it, closed to its size, open again as it is left.
  const ballAt = holdOf('R').addScaledVector(palmOf('R'), .022)
  ballAt.y -= .004
  const local = new T.Vector3(), ungrip = grip.clone().invert()
  const round = self.wrap('R', p => {
    local.copy(p).sub(ballAt).applyQuaternion(ungrip)
    return bunClearance(local)
  })
  // Positions are in model space, where their right hand is towards +x and ahead is -z.
  const act: Act = (beat, side, t, hold, out) => {
    if (side === 'L') {
      // Steadying the crate by its rim, and nudging the row straight while the bun is looked at.
      const nudge = beat === 'view' ? Math.sin(Math.PI * ease(t / hold)) : 0
      if (beat === 'ease') return 0
      set(out, [-.2 + .085 * nudge, .952 + .03 * nudge, -.43 - .03 * nudge], [.25, -.36, -.9], [.72 - .6 * nudge, -.68 - .3 * nudge, 0], .34 - .1 * nudge)
      return 1
    }
    const palmDown = [-.08, -1, 0] as const
    if (beat === 'take') {
      // Down over one, and the fingers close round it.
      const down = ease(t / (hold * .7)), grip = ease((t - hold * .45) / (hold * .5))
      set(out, [.18, .885 - .042 * down, -.3], [.1, -.5, -.86], palmDown, .12 + .5 * grip)
    } else if (beat === 'view') {
      // Turned up to the eyes and rolled a little each way.
      const roll = Math.sin(t / hold * Math.PI * 2) * ease(t / .2) * ease((hold - t) / .2)
      set(out, [.065, 1.12, -.29], [-.62, .16, -.77], [-.15 + .55 * roll, 1, .34], .5)
    } else if (beat === 'put') {
      const down = ease(t / (hold * .6)), free = ease((t - hold * .6) / (hold * .4))
      set(out, [-.045, .99 - .072 * down + .045 * free, -.47], [-.24, -.5, -.83], palmDown, .55 - .4 * free)
    } else if (beat === 'look') {
      set(out, [.2, .84, -.29], [-.2, -.25, -.95], palmDown, .2)
    } else return 0
    return 1
  }
  run((time, dt) => {
    const now = motion.apply(time)
    self.bones.torso.rotateX(.012 * Math.sin(time * 1.5))
    for (const side of ['L', 'R'] as const) {
      const weight = handAct(pack.beats, now, side, act, holds[side])
      placeHand(self, side, holds[side], weight, .6)
    }
    self.update(time, dt, 0)
    const held0 = Math.max(0, now.t - now.travel), going = ease(now.t / now.travel)
    const open = opened(round)
    self.shape('R', now.beat === 'take' ? mixShapes(change(alive(easy, time), open, going), round, ease((held0 - now.hold * .3) / (now.hold * .5)))
      : now.beat === 'view' ? alive(round, time * 3, 0, .2)
      : now.beat === 'put' ? mixShapes(round, open, ease((held0 - now.hold * .55) / (now.hold * .4)))
      : change(open, alive(easy, time), going))
    // The other hand hooks its fingers over the crate's rim.
    self.shape('L', now.beat === 'ease' ? idle(time, 2) : alive(mixShapes(carrying, hooked, .5), time, 2, .5))
    g.updateMatrixWorld(true)
    const t = now.t - now.travel
    held.visible = now.beat === 'view' || now.beat === 'take' && t > now.hold * .7 || now.beat === 'put' && t < now.hold * .6
    g.worldToLocal(self.bones.handR.localToWorld(held.position.copy(ballAt)))
    g.getWorldQuaternion(upright).invert()
    held.quaternion.copy(upright).multiply(self.bones.handR.getWorldQuaternion(turn)).multiply(grip)
    // The one laid down last stays until the next is brought over it, so nothing blinks out in view.
    laid.visible = !(now.beat === 'put' && t < now.hold * .6 && now.t > now.travel * .85)
    // The cap sits level on the crown and turns with the head.
    g.worldToLocal(self.bones.head.localToWorld(top.set(0, .15, -.01)))
    hat.position.copy(top)
    self.bones.head.getWorldQuaternion(turn)
    hat.quaternion.copy(upright.multiply(turn)).multiply(turn.setFromAxisAngle(a.set(0, 1, 0), Math.PI))
  })
  return g
}

export const kitchen: Record<string, () => T.Object3D> = {
  pincher1: pincher('mum', '#c4885a', pinchL as Clip, 1, 0),
  pincher2: pincher('clerk', '#b0764e', pinchL as Clip, .9, 1.3),
  pincher3: pincher('elder', '#c49a6a', pinchR as Clip, .82, 2.4),
  cook2: kneader,
  bunpacker: packer,
}
