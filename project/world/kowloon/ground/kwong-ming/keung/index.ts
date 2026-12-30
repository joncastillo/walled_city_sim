// Uncle Keung in the power cut: lights his candle, looks over his wares and tells Mei about the meter.
// Walks are NVIDIA MotionBricks takes (tools/keung-motion); hands and feet are solved here.
import * as T from 'three'
import walks from './walks.json'
import { person, block, type HandShape, type Person } from '../../../../../components/characters/people'
import type { Side } from '../../../../../components/characters/people/skeleton'
import { tag } from '../../../../../../engine/tag'
import { plant, hands } from './body'
import { SHAPES, row, unrow, mix, around, supporting, onFingers, pinching, stirred } from './grips'
import { props } from './props'
import { talk } from './talk'

type Walk = keyof typeof walks
// s is the finger shape as a row of numbers (grips.ts).
type Hand = { at: T.Vector3, f: T.Vector3, n: T.Vector3, s: number[], w: number }
type Key = { R?: Partial<Hand>, L?: Partial<Hand>, lean?: number, twist?: number, crouch?: number, tilt?: number, shift?: number,
  look?: T.Vector3 | null, smile?: number, live?: number }
type State = { R: Hand, L: Hand, lean: number, twist: number, crouch: number, tilt: number, shift: number, look: T.Vector3 | null, smile: number, live: number }
type Step = { update(dt: number): boolean, idle?: boolean, name?: string }

const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
const ease = (t: number) => { const c = T.MathUtils.clamp(t, 0, 1); return c * c * c * (c * (c * 6 - 15) + 10) }
const sides = ['L', 'R'] as const
const numbers = ['lean', 'twist', 'crouch', 'tilt', 'shift', 'smile', 'live'] as const

// The counter, his dead candle and the things he handles (the shop model's own measures). The matches lie on the
// paper stack and the stub goes on bare board, both clear of the jars and the lollipops along his side of the counter.
const wick = v(3.33, 1.019, 1.41)
const matchHome = v(2.91, .95, 1.50), stubHome = v(3.16, .893, 1.48)
const turned3 = (x: number, y: number, z: number) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z, 'YXZ'))
const basisTurn = (x: T.Vector3, y: T.Vector3) => new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x.clone().normalize(), y.clone().normalize(), x.clone().cross(y).normalize()))
// Across the left corner of the slips, between the diagonal pen and the brass bar.
const matchTurn = turned3(0, .9, 0)

// Finger shapes (grips.ts). Those fitted to a thing are worked out once, from his own hand.
const posed = (shape: HandShape) => ({ s: row(shape) })
const loose = posed(SHAPES.loose), open = posed(SHAPES.open), flat = posed(SHAPES.flat)

// Where a held thing sits in the hand: its own origin and turn, in the hand bone's space.
type Held = { side: Side, p: T.Vector3, q: T.Quaternion }
// A can or bottle across the palm, its top towards the thumb. `up` is how far above its middle the hand takes it.
const PALM = .0135
const across = (side: Side, radius: number, up: number): Held => {
  const q = basisTurn(v(1, 0, 0), v(0, 0, -1))
  return { side, q, p: v((side === 'R' ? -1 : 1) * (PALM + radius), -.074, -.006).sub(v(0, up, 0).applyQuaternion(q)) }
}
const tinHeld = across('R', .0325, -.004), sauceHeld = across('R', .031, -.022)
// The matchbox lies on the left fingers: width along them, the striking strips facing along and against them.
const boxHeld: Held = { side: 'L', p: v(.0228, -.092, -.008), q: basisTurn(v(0, -1, 0), v(-1, 0, 0)) }
// A match between thumb and finger, its head past the thumb. Its place is set from where his pads meet.
const matchAxis = v(-.45, -.45, -.77).normalize()
const matchHeld: Held = { side: 'R', p: v(0, 0, 0), q: new T.Quaternion().setFromUnitVectors(v(0, 1, 0), matchAxis) }
const tinHome = v(2.98, 1.338, .318), sauceHome = v(3.95, .993, .318)
const forward = v(0, 0, -1), palmDown = v(0, -1, 0)

// The counter's near edge and left end. A hand hanging or swinging beside him keeps outside them.
function clearOfCounter(wrist: T.Vector3, free: number) {
  const low = ease((1.16 - wrist.y) / .12) * ease(free * 3)
  if (!low || wrist.x < 2.67 || wrist.x > 3.71 || wrist.z > 1.8 || wrist.z < 1.18) return
  // Out by the nearest face, easing from one to another round the corners.
  const near = 1.8 - wrist.z, end = wrist.x - 2.67, far = wrist.z - 1.18
  const to = (d: number) => Math.exp(-d / .05), sum = to(near) + to(end) + to(far)
  wrist.z += (near * to(near) - far * to(far)) / sum * low
  wrist.x -= end * to(end) / sum * low
}

export function keung(scene: T.Scene, shade: T.Texture, girl: () => { model: T.Object3D, person: Person },
  candle: { burning(amount: number): void }) {
  const self = person('keeper', { top: '#6f8b80', bottom: '#4a4650' })
  const { model, bones } = self
  const grip = hands(self)
  const stand = bones.hips.position.y - .012
  model.updateMatrixWorld(true)
  const at = (b: T.Object3D) => b.getWorldPosition(new T.Vector3())
  const ankle = at(bones.ankleL).y
  const thigh = bones.kneeL.position.length(), shin = bones.ankleL.position.length()
  const armLength = bones.elbowL.position.length() + bones.handL.position.length()
  const shadow = new T.Mesh(new T.PlaneGeometry(.82, .72), new T.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false }))
  shadow.rotation.x = -Math.PI / 2
  shadow.position.set(0, .006, 0)
  model.add(shadow)
  scene.add(tag(model, 'shop-keeper'))
  const things = props(scene)
  const chat = talk(self, () => girl().person, document.querySelector<HTMLElement>('main')!)

  // Where he stands now. The feet stay exactly where a walk leaves them.
  const first = walks.toCandle[0]
  const spot = { x: first[0], z: first[1], yaw: first[2] }
  const feet = [first.slice(9, 13), first.slice(13, 17)]
  const hand = (): Hand => ({ at: v(spot.x, 1, spot.z), f: forward.clone(), n: palmDown.clone(), s: [...loose.s], w: 0 })
  const now: State = { R: hand(), L: hand(), lean: .05, twist: 0, crouch: 0, tilt: 0, shift: 0, look: wick.clone(), smile: 0, live: 0 }
  // What a walk adds on top.
  const gait = { bob: 0, lean: 0, twist: 0, roll: 0, nod: 0, turn: 0, weight: 0, L: v(0, -.5, 0), R: v(0, -.5, 0), lift: 0 }
  const head = { yaw: 0, pitch: 0, turning: 0, nodding: 0, tilt: 0, tilting: 0 }
  const extra = { nod: 0 }, swing = { L: 0, R: 0 }, idle = { shift: 0, to: 0, yaw: 0, pitch: 0, ty: 0, tp: 0, next: 0, look: 0 }
  // Things in his hands. Each settles into its grip over a moment from where the hand found it.
  // How far each hanging hand is being held off the counter, eased so it never jumps.
  const aside = { L: v(0, 0, 0), R: v(0, 0, 0) }, clear0 = v(0, 0, 0)
  // How far each heel is up as a foot is left behind, and how far the hips have sunk to the legs' reach.
  const heel = [0, 0], BALL = .12
  let sunk = 0
  const stood = [v(0, 0, 0), v(0, 0, 0)]
  const held: { thing: T.Object3D, hold: Held, from: T.Vector3, turn: T.Quaternion, t: number }[] = []
  const resting: { thing: T.Object3D, home: T.Vector3, turn: T.Quaternion, t: number }[] = []
  const match = pinching(self)
  matchHeld.p.copy(match.at)
  const pinched = posed(match.shape)
  const boxShape = onFingers(self, boxHeld.p, v(.018, .009, .028), boxHeld.q, block)
  const boxed = posed(boxShape), boxOpen = posed(mix(boxShape, SHAPES.open, .65))
  const tinShape = around(self, -(PALM + .0325), -.074, .0325), sauceShape = around(self, -(PALM + .031), -.074, .031)
  const still = { L: 1, R: 1 }
  let time = 0, settle = 1, burn = 0, lit = -1

  const grab = (thing: T.Object3D, hold: Held) => {
    const bone = bones[`hand${hold.side}`]
    bone.updateWorldMatrix(true, false)
    const back = bone.getWorldQuaternion(new T.Quaternion()).invert()
    held.push({ thing, hold, from: bone.worldToLocal(thing.position.clone()), turn: back.multiply(thing.quaternion), t: 0 })
  }
  const release = (thing: T.Object3D, home: T.Vector3, turn = new T.Quaternion()) => {
    const i = held.findIndex(h => h.thing === thing)
    if (i >= 0) held.splice(i, 1)
    resting.push({ thing, home, turn, t: 0 })
  }
  things.matches.position.copy(matchHome)
  things.matches.quaternion.copy(matchTurn)
  things.tin.position.copy(tinHome)
  things.sauce.position.copy(sauceHome)

  // Where the palm goes, and how it is turned, for the thing it holds to be at `point` with the hand turned so.
  const palmFor = (hold: Held, point: T.Vector3, q: T.Quaternion, fingers: { s: number[] }): Hand => {
    const at = point.clone().sub(hold.p.clone().applyQuaternion(q)).add(grip.centre(hold.side).clone().applyQuaternion(q))
    return { at, f: v(0, -1, 0).applyQuaternion(q), n: grip.palm(hold.side).applyQuaternion(q), s: [...fingers.s], w: 1 }
  }
  // The hand that holds a thing turned `turn` at `point`.
  const holding = (hold: Held, point: T.Vector3, turn: T.Quaternion, shape: { s: number[] }) => palmFor(hold, point, turn.clone().multiply(hold.q.clone().invert()), shape)
  // The hand whose fingers point along `f` with the palm to `n`, taking the thing at `point`.
  const taking = (hold: Held, point: T.Vector3, f: T.Vector3, n: T.Vector3, shape: { s: number[] }) => palmFor(hold, point, grip.facing(hold.side, f, n), shape)
  // A match whose head points along `axis`, pinched at `point`, the palm turned as near `n` as that allows.
  function pinch(point: T.Vector3, axis: T.Vector3, n: T.Vector3, shape: { s: number[] } = pinched): Hand {
    const frame = (a: T.Vector3, b: T.Vector3) => basisTurn(a, b.clone().addScaledVector(a, -b.dot(a) / a.lengthSq()))
    const own = frame(matchAxis, grip.palm('R')), want = frame(axis.clone().normalize(), n)
    return palmFor(matchHeld, point, want.multiply(own.invert()), shape)
  }

  // An action: eased keys from wherever he is now. A key names only what it changes; events fire once.
  function act(keys: [number, Key][], events: [number, () => void][] = []): Step {
    let t = 0, fired = 0, tracks: { times: number[], frames: State[], rows: number[][] } | undefined
    const copy = (h: Hand): Hand => ({ at: h.at.clone(), f: h.f.clone(), n: h.n.clone(), s: [...h.s], w: h.w })
    events.sort((a, b) => a[0] - b[0])
    const flatten = (s: State) => [...numbers.map(n => s[n]), ...sides.flatMap(side => {
      const h = s[side]
      return [...h.at.toArray(), ...h.f.toArray(), ...h.n.toArray(), ...h.s, h.w]
    })]
    function build() {
      let last: State = { ...now, R: copy(now.R), L: copy(now.L) }
      const times = [0], frames = [last]
      for (const [when, change] of keys) {
        const next: State = { ...last, ...change, R: { ...last.R, ...change.R }, L: { ...last.L, ...change.L } }
        times.push(when); frames.push(last = next)
      }
      // A hand at rest has no target of its own: it takes the one it is leaving or coming to.
      const placed = frames.map(s => ({ ...s, R: { ...s.R }, L: { ...s.L } }))
      for (const side of sides) for (let i = 0; i < placed.length; i++) {
        if (frames[i][side].w) continue
        const other = [i - 1, i + 1, i - 2, i + 2].find(j => frames[j]?.[side].w)
        if (other === undefined) continue
        const { at, f, n } = frames[other][side]
        Object.assign(placed[i][side], { at, f, n })
      }
      return { times, frames, rows: placed.map(flatten) }
    }
    // A curve through the keys that keeps its speed where the movement carries on and stops only where it turns back
    // or holds, so that a hand does not halt at every key.
    function slope(rows: number[][], times: number[], i: number, c: number) {
      if (i <= 0 || i >= rows.length - 1) return 0
      const before = (rows[i][c] - rows[i - 1][c]) / (times[i] - times[i - 1])
      const after = (rows[i + 1][c] - rows[i][c]) / (times[i + 1] - times[i])
      return before * after <= 0 ? 0 : 2 * before * after / (before + after)
    }
    return {
      update(dt) {
        tracks ??= build()
        const { times, frames, rows } = tracks
        t += dt
        let i = 0
        while (i < times.length - 2 && t >= times[i + 1]) i++
        const span = times[i + 1] - times[i], u = T.MathUtils.clamp((t - times[i]) / span, 0, 1)
        const u2 = u * u, u3 = u2 * u
        const value = rows[i].map((p, c) => (2 * u3 - 3 * u2 + 1) * p + (u3 - 2 * u2 + u) * span * slope(rows, times, i, c)
          + (3 * u2 - 2 * u3) * rows[i + 1][c] + (u3 - u2) * span * slope(rows, times, i + 1, c))
        let c = 0
        for (const n of numbers) now[n] = value[c++]
        now.look = frames[i + 1].look
        for (const side of sides) {
          const h = now[side]
          h.at.fromArray(value, c); c += 3
          h.f.fromArray(value, c).normalize(); c += 3
          h.n.fromArray(value, c).normalize(); c += 3
          for (let j = 0; j < h.s.length; j++) h.s[j] = value[c++]
          h.w = value[c++]
        }
        while (fired < events.length && t >= events[fired][0]) events[fired++][1]()
        return t >= times[times.length - 1]
      },
    }
  }

  // A walk: the baked take, eased in by the head first.
  function walk(name: Walk): Step {
    const table = walks[name]
    let frame = 0, rate = 1
    const goal = table[table.length - 1]
    const lead = act([[.35, { look: v(table[Math.min(30, table.length - 1)][0], 1.1, table[Math.min(30, table.length - 1)][1]),
      lean: .05, twist: 0, crouch: 0, tilt: 0, shift: 0, R: { w: 0, ...loose }, L: { w: 0, ...loose } }]])
    let leading = true
    return {
      name: name,
      update(dt) {
        if (leading) { leading = !lead.update(dt); return false }
        // He waits rather than walk into her.
        const next = table[Math.min(table.length - 1, Math.floor(frame) + 14)]
        const she = girl().model.position
        const near = Math.hypot(she.x - next[0], she.z - next[1]) < .42 && Math.hypot(she.x - next[0], she.z - next[1]) < Math.hypot(she.x - spot.x, she.z - spot.z)
        rate = T.MathUtils.damp(rate, near ? 0 : 1, 5, dt)
        frame = Math.min(table.length - 1, frame + dt * 30 * rate)
        const i = Math.min(table.length - 2, Math.floor(frame)), u = frame - i
        const c = (k: number) => table[i][k] + (table[i + 1][k] - table[i][k]) * u
        const turn = (k: number) => table[i][k] + Math.atan2(Math.sin(table[i + 1][k] - table[i][k]), Math.cos(table[i + 1][k] - table[i][k])) * u
        spot.x = c(0); spot.z = c(1); spot.yaw = turn(2)
        gait.bob = c(3); gait.lean = c(4); gait.twist = c(5); gait.roll = c(6); gait.nod = c(7); gait.turn = c(8)
        feet[0] = [c(9), c(10), c(11), turn(12)]
        feet[1] = [c(13), c(14), c(15), turn(16)]
        gait.L.set(c(17), c(18), c(19)); gait.R.set(c(20), c(21), c(22))
        gait.weight = ease(frame / 12) * ease((table.length - 1 - frame) / 14)
        const ahead = table[Math.min(table.length - 1, i + 28)]
        now.look = frame < table.length - 20 ? v(ahead[0] - Math.sin(ahead[2]) * .6, 1.05, ahead[1] - Math.cos(ahead[2]) * .6) : null
        if (frame >= table.length - 1) { spot.x = goal[0]; spot.z = goal[1]; gait.weight = 0; return true }
        return false
      },
    }
  }

  // Never quite still: after a walk the hips settle, and longer pauses get a small habit.
  let habit = 0
  const wait = (seconds: number, look: T.Vector3 | null): Step => {
    let inner: Step | undefined, t = 0
    return {
      name: 'wait', idle: true,
      update(dt) {
        if (!inner) {
          const lean = (Math.random() < .5 ? -1 : 1) * (.025 + Math.random() * .02)
          const keys: [number, Key][] = [
            [.22, { crouch: .02, lean: .09 }],
            [.75, { look, lean: .05, twist: 0, crouch: 0, tilt: lean, shift: lean, R: { w: 0, ...loose }, L: { w: 0, ...loose } }],
          ]
          if (seconds > 1.3) {
            const ahead = v(-Math.sin(spot.yaw), 0, -Math.cos(spot.yaw)), right = v(Math.cos(spot.yaw), 0, -Math.sin(spot.yaw))
            const put = (x: number, y: number, z: number) => v(spot.x, y, spot.z).addScaledVector(right, x).addScaledVector(ahead, z)
            if (habit++ % 2) {
              // Strokes his chin while he thinks: thumb to one side of it and finger to the other, drawn down to the point.
              const under = bones.chin.getWorldPosition(v(0, 0, 0)).addScaledVector(ahead, .05).addScaledVector(right, -.018)
              const stroke = (drop: number) => ({ at: under.clone().add(v(0, -.038 - drop, 0)).addScaledVector(ahead, -.028),
                f: right.clone().multiplyScalar(-.45).add(v(0, 1, 0)).addScaledVector(ahead, -.2), n: ahead.clone().multiplyScalar(-1).addScaledVector(right, -.5),
                ...posed(SHAPES.chin), w: 1 })
              keys.push([1.75, { R: stroke(-.012), tilt: .08, live: 1 }], [2.15, { R: stroke(.012) }], [2.55, { R: stroke(-.008) }], [2.95, { R: stroke(.014) }],
                [3.9, { R: { w: 0, ...loose }, tilt: 0, live: 0 }])
            } else {
              // Rubs his hands together.
              const palm = (s: number, up: number) => ({ at: put(s * .022, 1.19 + up, .22), f: ahead.clone().addScaledVector(right, -s * .35).add(v(0, .25, 0)), n: right.clone().multiplyScalar(-s), ...posed(SHAPES.rub), w: 1 })
              keys.push([1.4, { R: palm(1, 0), L: palm(-1, 0) }], [1.7, { R: palm(1, .025), L: palm(-1, -.02) }], [2.0, { R: palm(1, -.02), L: palm(-1, .025) }],
                [2.3, { R: palm(1, .012), L: palm(-1, -.01) }], [3.1, { R: { w: 0, ...loose }, L: { w: 0, ...loose } }])
            }
          }
          inner = act(keys)
        }
        const done = inner.update(dt)
        return (t += dt) > seconds && done
      },
    }
  }

  // Lighting the candle: take the box, a match, strike, carry the flame to the wick, shake it out, put the box back.
  function light(): Step {
    // The box held up in front of him, its length running to the right hand, tipped a little towards his eyes.
    const box = v(2.87, 1.21, 1.48)
    const boxTurn = turned3(.3, 0, 0).multiply(basisTurn(v(0, 0, -1), v(0, -1, 0)))
    const holdBox = holding(boxHeld, box, boxTurn, boxed)
    // Keep the sleeve flat until it is clear of the paper. Turn the palm over on the way up.
    const onStack = holding(boxHeld, matchHome, matchTurn, boxed)
    const halfTurn = matchTurn.clone().slerp(boxTurn, .5)
    const turning = holding(boxHeld, v(2.865, 1.115, 1.505), halfTurn, boxed)
    // Lead with the fingertips round the left end of the counter, outside the sweets.
    const pastEdge = (x: number, y: number, z: number): Hand => ({
      ...onStack, at: v(x, y, z), f: v(.2, -.32, -.93).normalize(), ...loose,
    })
    const over = (h: Hand, up: number, back: number, shape: { s: number[] } = open): Hand => ({ ...h, at: h.at.clone().add(v(-back * .5, up, back)), s: [...shape.s] })
    // Points by the box: along its length to the right, up, and towards him.
    const by = (x: number, y: number, z: number) => box.clone().add(v(x, y, z))
    const inBox = v(-1, -.08, -.05), palmIn = v(-.8, -.3, .3)
    const drawn = (x: number, y = .004) => pinch(by(x, y, .002), inBox, palmIn)
    const strikeAxis = v(-.5, -.55, -.6).normalize()
    const tipOn = (tip: T.Vector3) => pinch(tip.clone().addScaledVector(strikeAxis, -.046), strikeAxis, palmIn)
    const reachAxis = v(.45, -.62, -.66).normalize()
    const palmWick = v(-.9, -.4, -.3)
    const toWick = pinch(wick.clone().addScaledVector(reachAxis, -.046).add(v(0, .006, 0)), reachAxis, palmWick)
    const lifted = pinch(v(3.13, 1.17, 1.54), reachAxis, palmWick)
    const shake = (dx: number, dy: number) => pinch(v(3.17 + dx, 1.2 + dy, 1.56), v(.2 + dx * 6, .3 + dy * 6, -.9), v(-1, -dx * 5, 0))
    const stub = v(-.8, -.03, -.6).normalize()
    const drop = pinch(stubHome.clone().add(v(0, .004, 0)), stub, v(-.2, -1, 0))
    return act([
      // He sees it first, then reaches.
      [.7, { look: wick, lean: .09, shift: -.02 }],
      [1.3, { look: matchHome, lean: .2, twist: .08, L: pastEdge(2.715, .99, 1.735) }],
      [1.75, { L: pastEdge(2.78, 1.105, 1.615), lean: .23 }],
      [2.05, { L: over(onStack, .125, .025, boxOpen), lean: .26 }],
      [2.25, { L: over(onStack, .06, .012, boxOpen), lean: .29 }],
      [2.42, { L: over(onStack, 0, 0, boxOpen) }],
      [2.68, { L: onStack }],
      [2.88, { L: over(onStack, .075, 0, boxed), lean: .24 }],
      [3.1, { L: turning, lean: .18 }],
      [3.4, { L: holdBox, look: box, lean: .08, twist: 0, R: drawn(.11, .03) }],
      // Pinch a match at the end of the box and draw it out: thumb and finger part to take it, then close.
      [3.62, { R: { ...drawn(.062), s: row(mix(match.shape, SHAPES.open, .4)) } }],
      [3.88, { R: drawn(.052) }],
      [4.1, {}],
      [4.55, { R: drawn(.1) }],
      [5.0, { R: tipOn(by(.022, .002, .022)) }],
      [5.22, { R: tipOn(by(.022, .001, .019)) }],
      // The strike: quick, then on past the end of the box.
      [5.43, { R: tipOn(by(-.026, .004, .019)) }],
      [5.75, { R: tipOn(by(-.02, .075, .05)), look: by(-.01, .08, .04) }],
      [6.3, { L: { at: holdBox.at.clone().add(v(-.035, .01, .025)) } }],
      // Carry it gently to the wick, leaning in.
      [6.9, { R: lifted, look: wick, lean: .2, twist: .1 }],
      [7.6, { R: toWick, lean: .3, crouch: .03 }],
      // A steady hand with a small tremor while the wick takes.
      [8.0, { R: { at: toWick.at.clone().add(v(.004, .003, 0)) } }],
      [8.35, { R: toWick, look: wick.clone().add(v(0, .03, 0)), tilt: .08 }],
      [8.7, { R: { at: toWick.at.clone().add(v(-.003, -.002, .002)) } }],
      [8.9, { R: toWick }],
      [9.5, { R: lifted, lean: .14, crouch: 0, twist: .04 }],
      [9.68, { R: shake(.04, .036), tilt: 0 }],
      [9.82, { R: shake(-.036, -.032) }],
      [9.96, { R: shake(.03, .024) }],
      [10.1, { R: shake(-.018, -.012) }],
      [10.35, { R: shake(0, 0), look: v(3.16, 1.2, 1.5) }],
      [10.75, { R: over(drop, .09, .02, pinched), look: stubHome, lean: .24 }],
      [11.0, { R: drop }],
      [11.25, { R: { ...drop, s: row(mix(match.shape, SHAPES.open, .55)) } }],
      [11.5, { R: over(drop, .1, .02, loose) }],
      [11.9, { R: { w: 0, ...loose }, look: matchHome, L: turning }],
      [12.16, { L: over(onStack, .105, 0, boxed), lean: .24 }],
      [12.35, { L: over(onStack, .05, 0, boxed), lean: .26 }],
      [12.55, { L: onStack }],
      [12.82, { L: over(onStack, 0, 0, boxOpen) }],
      [13.05, { L: over(onStack, .115, .025, boxOpen) }],
      // Back the way it came: up, out past the edge and down to his side.
      [13.6, { L: pastEdge(2.78, 1.105, 1.615), lean: .12, twist: .03 }],
      [14.3, { L: pastEdge(2.715, .99, 1.735), lean: .06, twist: 0, look: wick.clone().add(v(0, .05, 0)), shift: .02 }],
      [14.9, { L: { w: 0 } }],
      [15.2, { smile: .5, tilt: .06 }],
      [16.0, { smile: .1, tilt: 0 }],
    ], [
      [.2, () => chat.say(0)],
      [2.55, () => grab(things.matches, boxHeld)],
      [3.9, () => { things.match.visible = true; things.unused(); grab(things.match, matchHeld); held[held.length - 1].t = 1 }],
      [5.36, () => things.strike()],
      [8.1, () => { lit = 0 }],
      [9.68, () => things.out()],
      [11.12, () => release(things.match, stubHome.clone().addScaledVector(stub, -.01), new T.Quaternion().setFromUnitVectors(T.Object3D.DEFAULT_UP, stub))],
      [12.6, () => release(things.matches, matchHome, matchTurn)],
    ])
  }

  // Take a thing off the shelf, look at it with both hands and set it back exactly where it was.
  function inspect(thing: T.Object3D, home: T.Vector3, view: T.Vector3, low: number, lean: number, half: number, bottle: boolean, stood: T.Vector3): Step {
    const inHand = bottle ? sauceHeld : tinHeld, fitted = bottle ? sauceShape : tinShape
    const wrap = posed(fitted), wide = posed(mix(fitted, SHAPES.open, .7))
    // While he reads it he turns from the shelf toward the light from the lane.
    const TURN = .42
    const round = (p: T.Vector3) => p.clone().sub(stood).applyAxisAngle(T.Object3D.DEFAULT_UP, TURN).add(stood)
    const spin = (d: T.Vector3) => d.applyAxisAngle(T.Object3D.DEFAULT_UP, TURN)
    view = round(view)
    // The hand comes in from the right with the thumb up and closes round it.
    const grasp = taking(inHand, home, v(-.25, .05, -1), v(-1, 0, 0), wrap)
    const side = grasp.at
    const out = { ...grasp, at: side.clone().add(v(0, .025, .11)) }
    const read = { at: view, f: spin(v(-.75, .15, -.65)), n: spin(v(-.65, .05, .75)), s: wrap.s, w: 1 }
    // Where the thing is, and which way its top points, with the hand in a pose.
    const held = (p: { at: T.Vector3, f: T.Vector3, n: T.Vector3 }) => {
      const q = grip.facing('R', p.f, p.n)
      return { at: p.at.clone().add(inHand.p.clone().sub(grip.centre('R')).applyQuaternion(q)), up: v(0, 1, 0).applyQuaternion(q.multiply(inHand.q)) }
    }
    const centre = (p: { at: T.Vector3, f: T.Vector3, n: T.Vector3 }) => held(p).at
    // The left palm up under its foot.
    const under = (p: { at: T.Vector3, f: T.Vector3, n: T.Vector3 }, drop = 0) => {
      const { at, up } = held(p), down = up.y < 0 ? up : up.clone().negate()
      // facing() preserves finger direction first. Keep it in the base plane as he tilts the tin.
      const f = spin(v(.75, .1, -.65)).projectOnPlane(down).normalize()
      return { at: at.addScaledVector(down, half + .0005 + drop), f, n: down.negate(), ...posed(SHAPES.cup), w: 1 }
    }
    // A tin is rolled to its end; a bottle is tipped up to the light and given two small shakes.
    const turned = bottle
      ? { ...read, at: view.clone().add(v(.02, .09, .05)), f: spin(v(-.8, .1, -.55)), n: spin(v(-.45, .5, .74)) }
      : { ...read, at: view.clone().add(v(0, .04, 0)), f: spin(v(-.75, .15, -.65)), n: spin(v(-.25, .9, .35)) }
    const near = { ...read, at: view.clone().add(v(-.012, .022, .045)) }
    const eyes = centre(read)
    const beats: [number, Key][] = bottle ? [
      [4.3, { R: turned, L: under(turned, .012), look: centre(turned), tilt: -.14, lean: .03 }],
      [5.2, { tilt: -.18, look: centre(turned).add(v(.02, -.03, 0)) }],
      [5.45, { R: { ...turned, at: turned.at.clone().add(v(0, -.028, 0)) }, L: under(turned, .032) }],
      [5.65, { R: turned, L: under(turned, .012) }],
      [5.85, { R: { ...turned, at: turned.at.clone().add(v(0, -.022, 0)) }, L: under(turned, .028) }],
      [6.05, { R: turned, L: under(turned, .012) }],
      [6.9, { look: centre(turned), tilt: -.06 }],
      [7.7, { R: read, L: under(read), look: eyes, tilt: .05, smile: .35 }],
    ] : [
      [4.4, { R: near, L: under(near), look: centre(near), tilt: .14, lean: .11 }],
      [5.2, { look: centre(near).add(v(0, -.025, 0)), tilt: .08 }],
      [6.1, { R: turned, L: under(turned), look: centre(turned).add(v(0, .02, 0)), tilt: -.08, lean: .06 }],
      [6.9, { tilt: -.12, look: centre(turned).add(v(-.02, 0, .02)) }],
      [7.7, { R: read, L: under(read), look: eyes, tilt: .03, smile: .3 }],
    ]
    return act([
      // Eyes, then weight, then the hand.
      [.55, { look: home, shift: .022, lean: lean * .35, L: { w: 0, ...loose } }],
      [1.25, { R: { ...grasp, at: side.clone().add(v(.04, .014, .075)), ...open }, lean, crouch: low, shift: .035 }],
      [1.7, { R: { ...grasp, at: side.clone().add(v(.012, 0, .006)), ...wide } }],
      [1.95, { R: grasp }],
      [2.15, {}],
      [2.75, { R: out, shift: .01 }],
      [3.5, { R: read, L: under(read, .03), look: eyes, lean: .07, crouch: 0, tilt: .07, shift: -.028, twist: TURN, live: 1 }],
      [3.75, { L: under(read) }],
      ...beats,
      [8.2, { smile: .05 }],
      [8.55, { L: under(read, .05) }],
      [9.05, { R: out, L: { w: 0, ...loose }, look: home, twist: 0, live: 0, tilt: 0, lean, crouch: low, shift: .028 }],
      [9.6, { R: grasp }],
      [9.8, {}],
      [10.05, { R: { ...grasp, ...wide } }],
      [10.4, { R: { ...grasp, at: side.clone().add(v(.045, .014, .085)), ...open }, look: home.clone().add(v(.25, -.1, 0)) }],
      [11.3, { R: { w: 0, ...loose }, lean: .05, crouch: 0, shift: 0 }],
    ], [[1.95, () => grab(thing, inHand)], [9.8, () => release(thing, home)]])
  }

  // Both hands settle on the counter's near edge, fingers on the bare board between the jars and cups, while he looks over his slips and then up the shop.
  function rest(): Step {
    const R = { at: v(3.127, .912, 1.718), f: v(-.12, -.04, -1), n: palmDown, ...flat, w: 1 }
    const L = { at: v(2.884, .903, 1.718), f: v(.12, -.04, -1), n: palmDown, s: row(mix(SHAPES.flat, SHAPES.loose, .2)), w: 1 }
    return act([
      [.5, { look: matchHome, lean: .1 }],
      [1.3, { R: { ...R, at: R.at.clone().add(v(0, .06, .04)) }, L: { ...L, at: L.at.clone().add(v(0, .06, .04)) }, lean: .2 }],
      [1.75, { R, L }],
      [3.6, { look: v(2.9, .9, 1.45), shift: -.03 }],
      [4.4, { look: v(1.2, 1.4, .8), shift: .02, twist: .12 }],
      [6.2, { look: v(1.4, 1.2, 1.0) }],
      [7.0, { look: wick.clone().add(v(0, .05, 0)), twist: 0, shift: 0 }],
      [8.2, {}],
      [9.3, { R: { w: 0, ...loose }, L: { w: 0, ...loose }, lean: .05 }],
    ])
  }

  // The talk about the power cut. He turns to her, nods, shifts his weight and lets his hands help.
  function converse(): Step {
    let line = 1, gap = .35, t = 0
    let gesture: Step | undefined, nodding = 0
    return {
      update(dt) {
        t += dt
        const she = girl().model.position
        const eyes = v(she.x, she.y + 1.18, she.z)
        const off = Math.atan2(spot.x - she.x, spot.z - she.z) - spot.yaw
        const want = T.MathUtils.clamp(Math.atan2(Math.sin(off), Math.cos(off)) * .5, -.55, .55)
        if (gesture) { if (gesture.update(dt)) gesture = undefined }
        // Clasped hands stay until the next thing he does with them.
        else if (!chat.speaking && line > 6) for (const side of sides) now[side].w = T.MathUtils.damp(now[side].w, 0, 3, dt)
        now.twist = T.MathUtils.damp(now.twist, want, 2.5, dt)
        nodding = T.MathUtils.damp(nodding, chat.speaking === 'keeper' ? 1 : 0, 4, dt)
        // Stressed words get a dip of the head; listening gets an ear turned to her.
        extra.nod = nodding * .055 * Math.max(0, Math.sin(t * 7.3)) * (.6 + .4 * Math.sin(t * 1.9))
        if (chat.speaking === 'mei') now.tilt = T.MathUtils.damp(now.tilt, .11, 2.5, dt)
        if (!gesture) now.look = eyes
        if (chat.speaking) return false
        const left = Math.hypot(she.x - spot.x, she.z - spot.z) > 3.4
        if (!left && (!chat.begin() || (gap -= dt) > 0)) return false
        if (left || line > 6) {
          chat.stop()
          extra.nod = 0
          return true
        }
        if (!chat.say(line)) return false
        const keeper = line % 2 === 0
        const yaw = spot.yaw + now.twist
        const ahead = v(-Math.sin(yaw), 0, -Math.cos(yaw)), right = v(Math.cos(yaw), 0, -Math.sin(yaw))
        const put = (x: number, y: number, z: number) => v(spot.x, y, spot.z).addScaledVector(right, x).addScaledVector(ahead, z)
        const palmUp = (s: number, x: number, y: number, z: number) =>
          ({ at: put(s * x, y, z), f: ahead.clone().addScaledVector(right, s * .45), n: v(0, 1, 0), ...posed(SHAPES.offer), w: 1 })
        const away = { R: { w: 0, ...loose }, L: { w: 0, ...loose } }
        if (line === 2) gesture = act([
          // Toward the meter out in the lane, then back to her.
          [.5, { look: v(1.25, 1.75, 4.38), shift: -.035 }],
          [1.0, { R: { at: put(.3, 1.3, .24), f: v(-.75, .15, 1), n: v(-.3, .9, .2), ...posed(SHAPES.show), w: 1 }, tilt: -.05 }],
          [1.6, {}],
          [2.3, { look: eyes, ...away, lean: .1 }],
          [3.0, { R: palmUp(1, .22, 1.19, .27), shift: .02 }],
          [3.9, { ...away, lean: .05, tilt: 0 }],
        ])
        else if (line === 4) gesture = act([
          // A shrug with both palms up, then an easy smile.
          [.3, { look: eyes, lean: .02, shift: .03 }],
          [.75, { R: palmUp(1, .28, 1.2, .2), L: palmUp(-1, .28, 1.19, .2), tilt: .16, lean: -.02 }],
          [1.25, { R: palmUp(1, .31, 1.24, .2), L: palmUp(-1, .3, 1.22, .2) }],
          [2.3, { ...away, tilt: -.06, lean: .08, smile: .45 }],
          [3.0, { look: v(1.3, 1.5, 1.4), shift: -.02, tilt: 0 }],
          [3.7, { look: eyes, smile: .25 }],
        ])
        else if (line === 6) gesture = act([
          [.45, { look: wick, lean: .1, shift: .025 }],
          [.9, { R: { at: put(.2, 1.22, .3), f: ahead.clone().add(v(0, .5, 0)), n: ahead.clone().negate(), ...posed(mix(SHAPES.offer, SHAPES.loose, .35)), w: 1 } }],
          [1.2, { R: { at: put(.2, 1.19, .34) } }],
          [1.9, { look: eyes, ...away, smile: .4, tilt: .06 }],
          [2.3, { lean: .14 }],
          [2.7, { lean: .07 }],
          [3.6, { smile: .2, tilt: 0, lean: .05 }],
        ])
        else {
          // Listening: he settles onto the other leg and takes one hand in the other in front of him, the right thumb
          // working over the left knuckles.
          // The right thumb strokes as it closes.
          const clasp = (s: number, up = 0, in_ = 0, press = 0) => ({ at: put(s * (.028 - in_), 1.13 + up + (s > 0 ? .012 : -.008), .2),
            f: ahead.clone().multiplyScalar(.5).addScaledVector(right, -s).add(v(0, -.25, 0)), n: s > 0 ? v(0, -1, 0).addScaledVector(ahead, -.3) : v(0, .6, 0).addScaledVector(ahead, -1),
            s: row(s > 0 ? { ...SHAPES.claspOver, thumb: [.7 + press * .25, .12 - press * .12, .2 + press * .25, .3 + press * .3] } : SHAPES.claspUnder), w: 1 })
          gesture = act([
            [.9, { look: eyes, shift: line === 3 ? -.03 : .03, lean: line === 5 ? .14 : .08, R: clasp(1), L: clasp(-1), smile: line === 5 ? .3 : .05, live: 1 }],
            [1.4, { R: clasp(1, .006, .006, 1) }],
            [1.9, { R: clasp(1) }],
            [2.4, { R: clasp(1, .004, .003, .8) }],
            [2.9, { R: clasp(1) }],
          ])
        }
        line++
        gap = keeper ? .6 : .3
        return false
      },
    }
  }
  // The order of his evening. After the first round he keeps going round the shelves.
  let talked = false, started = false
  const opening = (): Step[] => [walk('toCandle'), Object.assign(light(), { name: 'light' }), wait(1.4, wick)]
  const named = (name: string, s: Step) => Object.assign(s, { name })
  const round = (): Step[] => [
    walk('toShelfA'), wait(.5, tinHome), named('tin', inspect(things.tin, tinHome, v(3.07, 1.24, .55), 0, .1, .045, false, v(3.02, 1.24, .78))), wait(2.4, v(3.5, 1.3, .2)),
    walk('toShelfB'), wait(.4, sauceHome), named('sauce', inspect(things.sauce, sauceHome, v(3.98, 1.14, .51), .07, .27, .09, true, v(3.92, 1.19, .78))), wait(.8, v(4.2, 1.0, .2)),
    walk('toBack'), named('rest', rest()), wait(3 + Math.random() * 3, wick),
  ]
  let queue: Step[] = [], step: Step | undefined, returning: Step | undefined

  // A jump out of the shop can skip the next step of the conversation.
  function leave() {
    chat.stop()
    if (step?.name === 'talk') {
      step = undefined
      extra.nod = 0
    }
    talked = false
  }

  function update(dt: number) {
    const she = girl().model.position
    const near = Math.hypot(she.x - 2.6, she.z - 1.1)
    model.visible = near < 11
    if (!model.visible) {
      if (chat.active || talked) leave()
      return
    }
    dt = Math.min(dt, .05)
    time += dt
    if (!started) {
      if (near < 4.5) { started = true; queue = opening() }
    }
    // Talk when she comes to him, between actions or in a quiet moment.
    const close = Math.hypot(she.x - spot.x, she.z - spot.z) < 1.75 && she.x > 1.05 && she.z < 1.5
    if (started && !talked && close && burn > 0 && (!step || step.idle)) { talked = true; step = Object.assign(converse(), { name: 'talk' }) }
    // Once she has walked well away he is glad to tell it again.
    if (talked && Math.hypot(she.x - spot.x, she.z - spot.z) > 6) talked = false
    if (started && !step) { if (!queue.length) queue = round(); step = queue.shift() }
    if (step) { if (step.update(dt)) step = undefined }
    else if (!started) now.look = wick
    if (lit >= 0) { lit += dt; burn = Math.min(1, ease(lit / 1.2)); candle.burning(burn) }
    pose(dt)
    chat.update(dt)
    things.update(time, dt)
  }

  const euler = new T.Euler(0, 0, 0, 'YXZ'), palm = new T.Vector3(), rest0 = new T.Vector3()
  const turnTo = new T.Quaternion(), shoulder = new T.Vector3(), elbow = new T.Vector3(), joint = new T.Vector3()
  function pose(dt: number) {
    const w = gait.weight
    // Breathing, and small shifts of weight and gaze at uneven times.
    const breath = Math.sin(time * 1.75 + .5 * Math.sin(time * .31)), sway = Math.sin(time * .43) * .6 + Math.sin(time * .71 + 1.9) * .4
    if ((idle.next -= dt) <= 0) {
      idle.next = 1.6 + Math.random() * 3
      idle.to = (Math.random() - .5) * .045
      idle.ty = Math.random() < .35 ? 0 : (Math.random() - .5) * .5
      idle.tp = (Math.random() - .6) * .18
    }
    // While his hands are on something fine he keeps his eyes on it.
    const loose = !step || step.idle || step.name === 'rest' ? 1 : .18
    idle.shift = T.MathUtils.damp(idle.shift, idle.to * (1 - w), 1.3, dt)
    idle.yaw = T.MathUtils.damp(idle.yaw, idle.ty * loose, 6, dt)
    idle.pitch = T.MathUtils.damp(idle.pitch, idle.tp * loose, 6, dt)
    // How far each shoe is ahead of him drives the walk: pelvis, chest and arms.
    const fx = -Math.sin(spot.yaw), fz = -Math.cos(spot.yaw)
    const lead = feet.map(f => (f[0] - spot.x) * fx + (f[1] - spot.z) * fz)
    const onto = (feet[0][2] - feet[1][2]) / .055
    const spread = Math.min(1, Math.abs(lead[0] - lead[1]) / .42)
    model.position.set(spot.x, 0, spot.z)
    model.rotation.y = spot.yaw
    const shift = now.shift + idle.shift + sway * .008 * (1 - w) + .03 * onto * w
    bones.hips.position.set(shift, stand + (gait.bob + .012 - .018 * spread * spread) * w - now.crouch - .006 * Math.abs(shift) / .04, now.lean * .09)
    bones.hips.rotation.set(0, (lead[1] - lead[0]) * .16 * w, gait.roll * w - shift * .5)
    model.updateMatrixWorld(true)
    // A foot left behind rolls onto its ball and the heel comes up, as far as that lets the leg reach. The hips sink
    // only by what is still short.
    let drop = 0
    const leg = (thigh + shin) * .999
    for (const [i, side] of sides.entries()) {
      const [x, z, lift, yaw] = feet[i]
      bones[`hip${side}`].getWorldPosition(joint)
      const toeX = -Math.sin(yaw), toeZ = -Math.cos(yaw)
      const placed = (up: number) => {
        const along = BALL * (1 - Math.cos(up)) + ankle * Math.sin(up)
        return stood[i].set(x + toeX * along, ankle * Math.cos(up) + BALL * Math.sin(up) + lift, z + toeZ * along)
      }
      let want = 0
      if (lift < .002 && (x - joint.x) * fx + (z - joint.z) * fz < -.08)
        while (want < .75 && joint.distanceTo(placed(want)) > leg) want += .03
      heel[i] = T.MathUtils.damp(heel[i], want, lift < .002 ? 18 : 10, dt)
      placed(heel[i])
      const flat = Math.hypot(joint.x - stood[i].x, joint.z - stood[i].z)
      drop = Math.max(drop, joint.y - (stood[i].y + Math.sqrt(Math.max(.04, leg * leg - flat * flat))))
    }
    sunk = T.MathUtils.damp(sunk, drop, drop > sunk ? 22 : 10, dt)
    bones.hips.position.y -= sunk
    model.updateMatrixWorld(true)
    bones.torso.rotation.set(-(now.lean + (gait.lean + .06) * w) + breath * .016, now.twist + gait.twist * w + (lead[0] - lead[1]) * .34 * w,
      -gait.roll * w * .6 + bones.hips.rotation.z * -.8)
    for (const [i, side] of sides.entries()) {
      const [, , lift, yaw] = feet[i]
      plant(bones, side, stood[i], yaw, heel[i] + lift * 4)
    }
    // Head and eyes go first: they reach the target well before the body does.
    let yaw = gait.turn * w, pitch = 0
    if (now.look) {
      bones.head.getWorldPosition(joint)
      const dx = now.look.x - joint.x, dy = now.look.y - (joint.y + .08), dz = now.look.z - joint.z
      const off = Math.atan2(-dx, -dz) - spot.yaw - now.twist
      yaw = T.MathUtils.clamp(Math.atan2(Math.sin(off), Math.cos(off)), -1.15, 1.15)
      pitch = T.MathUtils.clamp(Math.atan2(dy, Math.hypot(dx, dz)) + now.lean, -.72, .4)
    }
    const spring = (at: number, speed: number, to: number, stiff: number, most: number): [number, number] => {
      const next = T.MathUtils.clamp(speed + (stiff * stiff * (to - at) - 2 * stiff * speed) * dt, -most, most)
      return [at + next * dt, next]
    }
    ;[head.yaw, head.turning] = spring(head.yaw, head.turning, T.MathUtils.clamp(yaw + idle.yaw, -1.2, 1.2), 8, 2.1)
    ;[head.pitch, head.nodding] = spring(head.pitch, head.nodding, pitch + idle.pitch - .012 * breath, 10, 1.6)
    ;[head.tilt, head.tilting] = spring(head.tilt, head.tilting, now.tilt, 9, 1.2)
    const nod = head.pitch - extra.nod * 2.2
    bones.neck.rotation.copy(euler.set(nod * .4, head.yaw * .4, head.tilt * .4))
    bones.head.rotation.copy(euler.set(nod * .6, head.yaw * .6, head.tilt * .6))
    model.updateMatrixWorld(true)
    const facing = spot.yaw
    let leftPose: HandShape = SHAPES.loose
    for (const side of sides) {
      const s = side === 'L' ? -1 : 1, h = now[side]
      bones[`arm${side}`].getWorldPosition(shoulder)
      // At rest the elbows stay a little bent, one more than the other; walking, each arm swings with the other leg.
      swing[side] = T.MathUtils.damp(swing[side], lead[side === 'L' ? 1 : 0] * w, 11, dt)
      const reach = T.MathUtils.clamp(swing[side] * 1.05, -.19, .23)
      rest0.set(s * (.06 + .008 * Math.sin(time * .8 + s)),
        -armLength - (side === 'L' ? .03 : .005) + breath * .01 + Math.abs(reach) * .28 + Math.max(0, reach) * .25 * w,
        -(side === 'L' ? .045 : .095) - reach + .018 * sway * s)
      joint.copy(gait[side]).multiplyScalar(armLength / .55).applyAxisAngle(T.Object3D.DEFAULT_UP, 0)
      rest0.lerp(joint, .4 * w).applyAxisAngle(T.Object3D.DEFAULT_UP, facing).add(shoulder)
      const amount = ease(h.w)
      grip.facing(side, h.f, h.n, turnTo)
      // The rest point is where the wrist goes; the hand target is where the palm goes.
      joint.copy(grip.centre(side)).applyQuaternion(turnTo).multiplyScalar(amount)
      palm.lerpVectors(rest0, h.at, amount)
      if (amount < 1) palm.addScaledVector(v(0, -.07, 0), 1 - amount)
      clearOfCounter(clear0.copy(palm), 1 - amount)
      palm.add(aside[side].lerp(clear0.sub(palm), 1 - Math.exp(-14 * dt)))
      // A hand held in the air is never dead still: it rides his breath, both hands together.
      palm.addScaledVector(joint.set(.004 * Math.sin(time * 1.1) + .002 * Math.sin(time * 2.9), .005 * breath, .003 * Math.sin(time * .8 + 1)), now.live * amount)
      joint.copy(grip.centre(side)).applyQuaternion(turnTo).multiplyScalar(amount)
      // Elbows stay wide of the chest, and turn with it.
      // With the hands low, as when he leans on the counter, the elbows point back and not out to the sides.
      const low = ease((1.1 - palm.y) / .2) * amount
      elbow.set(s * (.42 + .4 * amount * now.live - .3 * low), -.7 + .2 * low, .65 - .25 * amount * now.live + .2 * low).applyAxisAngle(T.Object3D.DEFAULT_UP, facing + now.twist)
      // Draw the elbow back as the hand rises beside the display, without spreading the upper arm.
      if (side === 'L' && step?.name === 'light') {
        joint.set(-.22, -.45, .9).applyAxisAngle(T.Object3D.DEFAULT_UP, facing + now.twist)
        elbow.lerp(joint, amount)
      }
      grip.place(side, palm, turnTo, amount, elbow)
      // Fingers are never quite still, least of all when the hand has nothing to do.
      const busy = held.some(item => item.hold.side === side)
      still[side] = T.MathUtils.damp(still[side], busy ? 0 : 1 - .6 * amount, 4, dt)
      const wanted = stirred(unrow(h.s), side, time, still[side])
      if (side === 'R') self.shape(side, wanted)
      else leftPose = wanted
    }
    for (const item of held) {
      const bone = bones[`hand${item.hold.side}`]
      bone.updateWorldMatrix(true, false)
      item.t = Math.min(1, item.t + dt / .22)
      const s = ease(item.t)
      item.thing.position.lerpVectors(item.from, item.hold.p, s)
      bone.localToWorld(item.thing.position)
      bone.getWorldQuaternion(item.thing.quaternion).multiply(turnTo.copy(item.turn).slerp(item.hold.q, s))
    }
    // Fit to this frame's prop after both wrists have moved, especially during the two shakes.
    self.shape('L', unrow(leftFingers(leftPose, ease(now.L.w), dt)))
    self.update(time, dt, now.smile)
    // What he has put down settles exactly into its place.
    for (let i = resting.length - 1; i >= 0; i--) {
      const item = resting[i]
      item.t += dt
      const s = Math.min(1, dt / Math.max(dt, .16 - item.t))
      item.thing.position.lerp(item.home, s)
      item.thing.quaternion.slerp(item.turn, s)
      if (item.t >= .16) resting.splice(i, 1)
    }
  }

  // The left hand under a tin or bottle closes its fingers on it where it is. The fit is a search, made a few times
  // a second; the fingers ease to it and never turn faster than a finger does.
  const left = row(SHAPES.loose)
  let fit: number[] | undefined, near = 0, since = 0
  function leftFingers(wanted: HandShape, weight: number, dt: number) {
    const item = held.find(one => one.thing === things.tin || one.thing === things.sauce)
    if (!item || !weight) near = 0
    else if ((since -= dt) <= 0) {
      since = .09
      const size = item.thing === things.tin ? [-.045, .045, .0325] : [-.09, .104, .031]
      const previous = near && fit ? unrow(fit).thumb : undefined
      const under = supporting(self, item.thing, size[0], size[1], size[2], previous)
      near = under.near
      if (under.shape) fit = row(under.shape)
    }
    const to = row(wanted), most = 4 * dt
    if (near && fit) to.forEach((value, i) => to[i] = value + (fit![i] - value) * ease(near * weight))
    to.forEach((value, i) => left[i] += T.MathUtils.clamp(value - left[i], -most, most))
    return left
  }

  // Mei cannot walk through him, but can always walk away.
  function clear(x: number, z: number) {
    if (!model.visible) return true
    const she = girl().model.position
    const next = Math.hypot(x - spot.x, z - spot.z)
    return next > .33 || next >= Math.hypot(she.x - spot.x, she.z - spot.z)
  }
  // Capture scripts read what he is doing.
  if (import.meta.env.DEV) scene.userData.keung = () => step?.name ?? (step ? 'act' : 'none')
  function conversation() {
    return { x: spot.x, z: spot.z, speaking: chat.speaking, complete: talked && step?.name !== 'talk' }
  }
  return { update, clear, conversation, leave }
}
