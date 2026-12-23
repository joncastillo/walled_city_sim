// Uncle Keung in the power cut: lights his candle, looks over his wares and tells Mei about the meter.
// Walks are NVIDIA MotionBricks takes (tools-project/keung-motion); hands and feet are solved here.
import * as T from 'three'
import walks from './walks.json'
import { person, type Person } from '../../../../../components/characters/people'
import type { Side } from '../../../../../components/characters/people/skeleton'
import { tag } from '../../../../../engine/tag'
import { plant, hands } from './body'
import { props } from './props'
import { talk } from './talk'

type Walk = keyof typeof walks
type Hand = { at: T.Vector3, f: T.Vector3, n: T.Vector3, g: number, w: number }
type Key = { R?: Partial<Hand>, L?: Partial<Hand>, lean?: number, twist?: number, crouch?: number, tilt?: number, shift?: number,
  look?: T.Vector3 | null, smile?: number }
type State = { R: Hand, L: Hand, lean: number, twist: number, crouch: number, tilt: number, shift: number, look: T.Vector3 | null, smile: number }
type Step = { update(dt: number): boolean, idle?: boolean }

const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
const ease = (t: number) => { const c = T.MathUtils.clamp(t, 0, 1); return c * c * c * (c * (c * 6 - 15) + 10) }
const sides = ['L', 'R'] as const
const numbers = ['lean', 'twist', 'crouch', 'tilt', 'shift', 'smile'] as const

// The counter, his dead candle and the things he handles (the shop model's own measures).
const wick = v(3.33, 1.019, 1.41)
const matchHome = v(3.02, .95, 1.545), stubHome = v(3.15, .945, 1.6)
const tinHome = v(2.98, 1.338, .318), sauceHome = v(3.95, .993, .318)
const forward = v(0, 0, -1), palmDown = v(0, -1, 0)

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
  const hand = (): Hand => ({ at: v(spot.x, 1, spot.z), f: forward.clone(), n: palmDown.clone(), g: .28, w: 0 })
  const now: State = { R: hand(), L: hand(), lean: .05, twist: 0, crouch: 0, tilt: 0, shift: 0, look: wick.clone(), smile: 0 }
  // What a walk adds on top.
  const gait = { bob: 0, lean: 0, twist: 0, roll: 0, nod: 0, turn: 0, weight: 0, L: v(0, -.5, 0), R: v(0, -.5, 0), lift: 0 }
  const head = { yaw: 0, pitch: 0 }
  const held: { thing: T.Object3D, side: Side, rel: T.Matrix4 }[] = []
  let time = 0, settle = 1, burn = 0, lit = -1

  const grab = (side: Side, thing: T.Object3D) => {
    bones[`hand${side}`].updateWorldMatrix(true, false)
    thing.updateMatrixWorld()
    held.push({ thing, side, rel: bones[`hand${side}`].matrixWorld.clone().invert().multiply(thing.matrixWorld) })
  }
  const release = (thing: T.Object3D, home?: T.Vector3) => {
    const i = held.findIndex(h => h.thing === thing)
    if (i >= 0) held.splice(i, 1)
    if (home) { thing.position.copy(home); thing.quaternion.identity() }
  }
  things.matches.position.copy(matchHome)
  things.tin.position.copy(tinHome)
  things.sauce.position.copy(sauceHome)

  // The palm position and turn that puts the pinch of thumb and finger on a point.
  const pinchLocal = (side: Side) => bones[`grip${side}`].position.clone().add(v(0, -.028, 0))
  function pinch(point: T.Vector3, f: T.Vector3, n: T.Vector3): Partial<Hand> {
    const q = grip.facing('R', f, n)
    const offset = pinchLocal('R').sub(grip.centre('R')).applyQuaternion(q)
    return { at: point.clone().sub(offset), f: f.clone().normalize(), n: n.clone(), g: .62, w: 1 }
  }

  // An action: eased keys from wherever he is now. A key names only what it changes; events fire once.
  function act(keys: [number, Key][], events: [number, () => void][] = []): Step {
    let t = 0, frames: [number, State][] | undefined, fired = 0
    const copy = (h: Hand): Hand => ({ at: h.at.clone(), f: h.f.clone(), n: h.n.clone(), g: h.g, w: h.w })
    events.sort((a, b) => a[0] - b[0])
    return {
      update(dt) {
        if (!frames) {
          let last: State = { ...now, R: copy(now.R), L: copy(now.L) }
          frames = [[0, last]]
          for (const [when, change] of keys) {
            const next: State = { ...last, ...change, R: { ...last.R, ...change.R }, L: { ...last.L, ...change.L } }
            frames.push([when, last = next])
          }
        }
        t += dt
        let i = 0
        while (i < frames.length - 2 && t >= frames[i + 1][0]) i++
        const [t0, a] = frames[i], [t1, b] = frames[i + 1]
        const s = ease((t - t0) / (t1 - t0))
        for (const n of numbers) now[n] = a[n] + (b[n] - a[n]) * s
        now.look = b.look
        for (const side of sides) {
          const h = now[side], p = a[side], q = b[side]
          // A hand leaving or returning to rest has no old target to travel from.
          const from = p.w === 0 ? q : p, to = q.w === 0 ? p : q
          h.at.lerpVectors(from.at, to.at, s)
          h.f.lerpVectors(from.f, to.f, s).normalize()
          h.n.lerpVectors(from.n, to.n, s).normalize()
          h.g = p.g + (q.g - p.g) * s
          h.w = p.w + (q.w - p.w) * s
        }
        while (fired < events.length && t >= events[fired][0]) events[fired++][1]()
        return t >= frames[frames.length - 1][0]
      },
    }
  }

  // A walk: the baked take, eased in by the head first.
  let blocked = false
  function walk(name: Walk): Step {
    const table = walks[name]
    let frame = 0, rate = 1
    const goal = table[table.length - 1]
    const lead = act([[.35, { look: v(table[Math.min(30, table.length - 1)][0], 1.1, table[Math.min(30, table.length - 1)][1]),
      lean: .05, twist: 0, crouch: 0, tilt: 0, shift: 0, R: { w: 0, g: .28 }, L: { w: 0, g: .28 } }]])
    let leading = true
    return {
      update(dt) {
        if (leading) { leading = !lead.update(dt); return false }
        // He waits rather than walk into her.
        const next = table[Math.min(table.length - 1, Math.floor(frame) + 14)]
        const she = girl().model.position
        const near = Math.hypot(she.x - next[0], she.z - next[1]) < .42 && Math.hypot(she.x - next[0], she.z - next[1]) < Math.hypot(she.x - spot.x, she.z - spot.z)
        blocked = near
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

  const wait = (seconds: number, look: T.Vector3 | null): Step => {
    const settleIn = act([[.9, { look, lean: .05, twist: 0, crouch: 0, tilt: 0, shift: (Math.random() - .5) * .07,
      R: { w: 0, g: .3 }, L: { w: 0, g: .24 } }]])
    let t = 0
    return { idle: true, update(dt) { settleIn.update(dt); return (t += dt) > seconds } }
  }

  // Lighting the candle: take the box, a match, strike, carry the flame to the wick, shake it out, put the box back.
  function light(): Step {
    const box = v(2.99, 1.16, 1.53)
    const up = matchHome.clone().add(v(0, .016, 0))
    const holdBox = { at: box.clone().add(v(-.016, 0, 0)), f: forward, n: v(1, 0, 0), g: .5, w: 1 }
    const inBox = v(0, 0, -1), flat = v(0, -1, 0)
    const strikeAxis = v(-.5, -.8, -.2).normalize()
    const tipOn = (tip: T.Vector3) => pinch(tip.clone().addScaledVector(strikeAxis, -.047), strikeAxis, v(-.6, .2, .5))
    const reachAxis = v(.55, -.3, -.75).normalize()
    const toWick = pinch(wick.clone().addScaledVector(reachAxis, -.047).add(v(0, .006, 0)), reachAxis, v(-.5, -.8, -.1))
    const lifted = pinch(v(3.13, 1.16, 1.52), reachAxis, v(-.5, -.8, -.1))
    const shake = (dx: number, dy: number) => pinch(v(3.16 + dx, 1.14 + dy, 1.55), v(.2, .3, -.9), v(-1, 0, 0))
    const drop = pinch(stubHome.clone().add(v(0, 0, .02)), inBox, flat)
    return act([
      // He sees it first, then reaches.
      [.7, { look: wick, lean: .09, shift: -.02 }],
      [1.3, { look: matchHome, lean: .2, twist: .08 }],
      [2.0, { L: { at: up.clone().add(v(0, .045, .02)), f: forward, n: palmDown, g: .15, w: 1 }, lean: .27 }],
      [2.4, { L: { at: up, g: .48 } }],
      [2.6, {}],
      [3.4, { L: holdBox, look: box, lean: .08, twist: 0, R: pinch(box.clone().add(v(.07, .03, .09)), inBox, v(-1, 0, 0)) }],
      // Pinch a match at the end of the box and draw it out.
      [3.85, { R: pinch(box.clone().add(v(0, 0, .044)), inBox, v(-1, 0, 0)) }],
      [4.1, {}],
      [4.55, { R: pinch(box.clone().add(v(.01, .02, .105)), inBox, v(-1, 0, 0)) }],
      [5.0, { R: tipOn(box.clone().add(v(.004, .022, .034))) }],
      [5.25, {}],
      // The strike: quick, then on past the end of the box.
      [5.43, { R: tipOn(box.clone().add(v(0, .019, -.03))) }],
      [5.75, { R: tipOn(box.clone().add(v(.05, .07, -.05))), look: box.clone().add(v(.05, .08, -.04)) }],
      [6.3, { L: { at: v(2.88, 1.08, 1.56) } }],
      // Carry it gently to the wick, leaning in.
      [6.9, { R: lifted, look: wick, lean: .2, twist: .1 }],
      [7.6, { R: toWick, lean: .3, crouch: .03 }],
      [8.9, {}],
      [9.5, { R: lifted, lean: .14, crouch: 0, twist: .04 }],
      [9.68, { R: shake(.035, .02) }],
      [9.8, { R: shake(-.03, -.02) }],
      [9.92, { R: shake(.028, .012) }],
      [10.06, { R: shake(-.018, -.008) }],
      [10.3, { R: shake(0, 0), look: v(3.16, 1.14, 1.5) }],
      [11.0, { R: drop, look: stubHome, lean: .24 }],
      [11.25, { R: { ...drop, g: .15 } }],
      [11.9, { R: { w: 0, g: .3 }, look: matchHome, L: { at: up.clone().add(v(0, .08, .05)), f: forward, n: palmDown } }],
      [12.5, { L: { at: up }, lean: .26 }],
      [12.75, { L: { g: .15 } }],
      [13.5, { L: { w: 0, g: .24 }, lean: .06, twist: 0, look: wick.clone().add(v(0, .05, 0)), shift: .02 }],
      [14.6, { smile: .5, tilt: .06 }],
      [15.6, { smile: .1, tilt: 0 }],
    ], [
      [.2, () => chat.say(0)],
      [2.4, () => grab('L', things.matches)],
      [3.9, () => { things.match.visible = true; things.unused(); grab('R', things.match) }],
      [5.36, () => things.strike()],
      [8.1, () => { lit = 0 }],
      [9.68, () => things.out()],
      [11.1, () => release(things.match)],
      [12.6, () => release(things.matches, matchHome)],
    ])
  }

  // Take a thing off the shelf, read its label, turn it over and set it back exactly where it was.
  function inspect(thing: T.Object3D, home: T.Vector3, view: T.Vector3, low: number, lean: number): Step {
    const side = home.clone().add(v(.047, -.002, .006))
    const aim = v(-.25, .05, -1)
    const grasp = { at: side, f: aim, n: v(-1, 0, 0), g: .52, w: 1 }
    const out = { ...grasp, at: side.clone().add(v(0, .02, .11)) }
    const read = { at: view, f: v(-.7, .1, -.7), n: v(-.7, .1, .7), g: .52, w: 1 }
    const roll = { at: view.clone().add(v(0, .035, 0)), f: v(-.7, .1, -.7), n: v(-.1, 1, .1), g: .46, w: 1 }
    const under = { at: view.clone().add(v(-.085, -.05, .0)), f: v(.8, 0, -.5), n: v(.2, 1, 0), g: .25, w: 1 }
    const eyes = view.clone().add(v(-.03, .01, 0))
    return act([
      [.6, { look: home, lean: lean * .5 }],
      [1.35, { R: { ...grasp, at: side.clone().add(v(.035, .012, .07)), g: .12 }, lean, crouch: low }],
      [1.75, { R: { ...grasp, g: .12 } }],
      [2.05, { R: grasp }],
      [2.25, {}],
      [2.8, { R: out }],
      [3.7, { R: read, L: under, look: eyes, lean: .07, crouch: 0, tilt: .09, shift: -.025 }],
      [4.9, { R: { ...read, at: view.clone().add(v(-.008, .012, .012)) }, tilt: .13 }],
      [5.7, { R: roll, L: { ...under, at: under.at.clone().add(v(0, -.02, 0)) }, tilt: -.05 }],
      [6.9, { look: eyes.clone().add(v(0, .03, 0)), tilt: -.09 }],
      [7.7, { R: read, L: under, tilt: .02, smile: .35 }],
      [8.3, { smile: .05 }],
      [8.9, { R: out, L: { w: 0, g: .24 }, look: home, tilt: 0, lean, crouch: low, shift: 0 }],
      [9.5, { R: grasp }],
      [9.75, {}],
      [10.05, { R: { ...grasp, g: .12 } }],
      [10.5, { R: { ...grasp, at: side.clone().add(v(.04, .012, .08)) } }],
      [11.4, { R: { w: 0, g: .3 }, lean: .05, crouch: 0 }],
    ], [[2.05, () => grab('R', thing)], [9.75, () => release(thing, home)]])
  }

  // Both palms settle on the counter while he looks over his slips and then up the shop.
  function rest(): Step {
    const R = { at: v(3.17, .903, 1.64), f: v(-.15, -.06, -1), n: palmDown, g: .1, w: 1 }
    const L = { at: v(2.8, .903, 1.64), f: v(.2, -.06, -1), n: palmDown, g: .1, w: 1 }
    return act([
      [.5, { look: matchHome, lean: .1 }],
      [1.3, { R: { ...R, at: R.at.clone().add(v(0, .06, .04)) }, L: { ...L, at: L.at.clone().add(v(0, .06, .04)) }, lean: .2 }],
      [1.75, { R, L }],
      [3.6, { look: v(2.9, .9, 1.45), shift: -.03 }],
      [4.4, { look: v(1.2, 1.4, .8), shift: .02, twist: .12 }],
      [6.2, { look: v(1.4, 1.2, 1.0) }],
      [7.0, { look: wick.clone().add(v(0, .05, 0)), twist: 0, shift: 0 }],
      [8.2, {}],
      [9.3, { R: { w: 0, g: .3 }, L: { w: 0, g: .24 }, lean: .05 }],
    ])
  }

  // The talk about the power cut. He turns to her, and his right hand helps the longer lines along.
  function converse(): Step {
    let line = 1, gap = .4, t = 0, started = false
    let gesture: Step | undefined
    return {
      update(dt) {
        t += dt
        const she = girl().model.position
        const eyes = v(she.x, she.y + 1.18, she.z)
        now.look = eyes
        const want = T.MathUtils.clamp(Math.atan2(Math.sin(Math.atan2(spot.x - she.x, spot.z - she.z) - spot.yaw),
          Math.cos(Math.atan2(spot.x - she.x, spot.z - she.z) - spot.yaw)) * .45, -.5, .5)
        if (gesture?.update(dt)) gesture = undefined
        now.twist = T.MathUtils.damp(now.twist, want, 3, dt)
        if (!gesture) for (const side of sides) { now[side].w = T.MathUtils.damp(now[side].w, 0, 4, dt) }
        if (chat.speaking) return false
        if ((gap -= dt) > 0) return false
        // She has walked off: let it drop.
        if (Math.hypot(she.x - spot.x, she.z - spot.z) > 3.4) return true
        if (line > 6) return true
        chat.say(line)
        const keeper = line % 2 === 0
        if (keeper) {
          // Palm up, out to the side of his body toward her.
          const yaw = spot.yaw + now.twist
          const ahead = v(-Math.sin(yaw), 0, -Math.cos(yaw)), right = v(Math.cos(yaw), 0, -Math.sin(yaw))
          const chest = v(spot.x, 1.08, spot.z).addScaledVector(ahead, .3).addScaledVector(right, .2)
          const open = { at: chest, f: ahead.clone().addScaledVector(right, .3), n: v(0, 1, 0), g: .12, w: 1 }
          gesture = act([
            [.55, { R: open, tilt: line === 4 ? .1 : -.04, lean: .1 }],
            [1.3, { R: { ...open, at: chest.clone().addScaledVector(right, .05).add(v(0, -.04, 0)) } }],
            [1.75, { R: { ...open, at: chest.clone().add(v(0, .03, 0)) }, tilt: line === 4 ? -.08 : .03 }],
            [2.8, { R: { w: 0, g: .3 }, tilt: 0, lean: .06, smile: line >= 4 ? .4 : 0 }],
          ])
        }
        line++
        gap = keeper ? .65 : .4
        started = true
        return false
      },
    }
  }

  // The order of his evening. After the first round he keeps going round the shelves.
  let talked = false, started = false
  const opening = (): Step[] => [walk('toCandle'), light(), wait(1.4, wick)]
  const round = (): Step[] => [
    walk('toShelfA'), wait(.5, tinHome), inspect(things.tin, tinHome, v(3.05, 1.27, .53), 0, .1), wait(1.6, v(3.5, 1.3, .2)),
    walk('toShelfB'), wait(.4, sauceHome), inspect(things.sauce, sauceHome, v(3.99, 1.22, .52), .07, .27), wait(1.2, v(4.2, 1.0, .2)),
    walk('toBack'), rest(), wait(3 + Math.random() * 3, wick),
  ]
  let queue: Step[] = [], step: Step | undefined, returning: Step | undefined

  function update(dt: number) {
    const she = girl().model.position
    const near = Math.hypot(she.x - 2.6, she.z - 1.1)
    model.visible = near < 11
    if (!model.visible) return
    dt = Math.min(dt, .05)
    time += dt
    if (!started) {
      if (near < 4.5) { started = true; queue = opening() }
    }
    // Talk when she comes to him, between actions or in a quiet moment.
    const close = Math.hypot(she.x - spot.x, she.z - spot.z) < 1.75 && she.x > 1.05 && she.z < 1.5
    if (started && !talked && close && burn > 0 && (!step || step.idle)) { talked = true; step = converse() }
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
    const breath = Math.sin(time * 1.7), sway = Math.sin(time * .43) * .6 + Math.sin(time * .71 + 1.9) * .4
    model.position.set(spot.x, 0, spot.z)
    model.rotation.y = spot.yaw
    const shift = now.shift + sway * .012 * (1 - w)
    bones.hips.position.set(shift, stand + gait.bob * w - now.crouch, now.lean * .09)
    bones.hips.rotation.set(0, 0, gait.roll * w - shift * .35)
    model.updateMatrixWorld(true)
    // Never lift the hips beyond what both planted legs can reach.
    let drop = 0
    for (const [i, side] of sides.entries()) {
      bones[`hip${side}`].getWorldPosition(joint)
      const flat = Math.hypot(joint.x - feet[i][0], joint.z - feet[i][1])
      const reach = ankle + feet[i][2] + Math.sqrt(Math.max(.04, ((thigh + shin) * .999) ** 2 - flat * flat))
      drop = Math.max(drop, joint.y - reach)
    }
    bones.hips.position.y -= drop
    model.updateMatrixWorld(true)
    bones.torso.rotation.set(-(now.lean + gait.lean * w) + breath * .007, now.twist + gait.twist * w,
      -gait.roll * w * .6 + bones.hips.rotation.z * -.7)
    for (const [i, side] of sides.entries()) {
      const [x, z, lift, yaw] = feet[i]
      plant(bones, side, palm.set(x, ankle + lift, z), yaw, lift * 5)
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
    head.yaw = T.MathUtils.damp(head.yaw, yaw + .035 * Math.sin(time * .9) * Math.sin(time * .37), 7, dt)
    head.pitch = T.MathUtils.damp(head.pitch, pitch + .02 * Math.sin(time * 1.3), 7, dt)
    bones.neck.rotation.copy(euler.set(head.pitch * .4, head.yaw * .4, now.tilt * .4))
    bones.head.rotation.copy(euler.set(head.pitch * .6, head.yaw * .6, now.tilt * .6))
    model.updateMatrixWorld(true)
    const facing = spot.yaw
    for (const side of sides) {
      const s = side === 'L' ? -1 : 1, h = now[side]
      bones[`arm${side}`].getWorldPosition(shoulder)
      // At rest the arm hangs by the hip and drifts a little; walking it follows the take.
      rest0.set(s * (.055 + .006 * Math.sin(time * .8 + s)), -armLength - .045 + breath * .004, -.025 + .012 * sway * s)
      rest0.lerp(joint.copy(gait[side]).multiplyScalar(armLength / .55), w)
      rest0.applyAxisAngle(T.Object3D.DEFAULT_UP, facing).add(shoulder)
      const amount = ease(h.w)
      grip.facing(side, h.f, h.n, turnTo)
      // The rest point is where the wrist goes; the hand target is where the palm goes.
      joint.copy(grip.centre(side)).applyQuaternion(turnTo).multiplyScalar(amount)
      palm.lerpVectors(rest0, h.at, amount)
      if (amount < 1) palm.addScaledVector(v(0, -.07, 0), 1 - amount)
      elbow.set(s * .55, -.75, .55).applyAxisAngle(T.Object3D.DEFAULT_UP, facing)
      grip.place(side, palm, turnTo, amount, elbow)
      const g = h.g + .025 * Math.sin(time * .6 + s * 2) * (1 - amount)
      self.close(side, g)
    }
    self.update(time, dt, now.smile)
    for (const { thing, side, rel } of held) {
      bones[`hand${side}`].updateWorldMatrix(true, false)
      new T.Matrix4().multiplyMatrices(bones[`hand${side}`].matrixWorld, rel).decompose(thing.position, thing.quaternion, joint)
    }
    // The match sits between his thumb and finger.
    if (held.some(h => h.thing === things.match)) {
      const r = bones.handR
      things.match.position.copy(pinchLocal('R')).applyMatrix4(r.matrixWorld)
      r.getWorldQuaternion(things.match.quaternion).multiply(turnTo.setFromUnitVectors(T.Object3D.DEFAULT_UP, v(0, -1, 0)))
    }
  }

  // Mei cannot walk through him, but can always walk away.
  function clear(x: number, z: number) {
    if (!model.visible) return true
    const she = girl().model.position
    const next = Math.hypot(x - spot.x, z - spot.z)
    return next > .33 || next >= Math.hypot(she.x - spot.x, she.z - spot.z)
  }
  return { update, clear, model, get blocked() { return blocked }, state: () => ({ spot, burn, talked, held: held.length }) }
}
