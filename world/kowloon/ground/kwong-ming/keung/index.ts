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
  look?: T.Vector3 | null, smile?: number, live?: number }
type State = { R: Hand, L: Hand, lean: number, twist: number, crouch: number, tilt: number, shift: number, look: T.Vector3 | null, smile: number, live: number }
type Step = { update(dt: number): boolean, idle?: boolean, name?: string }

const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
const ease = (t: number) => { const c = T.MathUtils.clamp(t, 0, 1); return c * c * c * (c * (c * 6 - 15) + 10) }
const sides = ['L', 'R'] as const
const numbers = ['lean', 'twist', 'crouch', 'tilt', 'shift', 'smile', 'live'] as const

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
  const now: State = { R: hand(), L: hand(), lean: .05, twist: 0, crouch: 0, tilt: 0, shift: 0, look: wick.clone(), smile: 0, live: 0 }
  // What a walk adds on top.
  const gait = { bob: 0, lean: 0, twist: 0, roll: 0, nod: 0, turn: 0, weight: 0, L: v(0, -.5, 0), R: v(0, -.5, 0), lift: 0 }
  const head = { yaw: 0, pitch: 0 }
  const extra = { nod: 0 }, swing = { L: 0, R: 0 }, idle = { shift: 0, to: 0, yaw: 0, pitch: 0, ty: 0, tp: 0, next: 0, look: 0 }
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
  function walk(name: Walk): Step {
    const table = walks[name]
    let frame = 0, rate = 1
    const goal = table[table.length - 1]
    const lead = act([[.35, { look: v(table[Math.min(30, table.length - 1)][0], 1.1, table[Math.min(30, table.length - 1)][1]),
      lean: .05, twist: 0, crouch: 0, tilt: 0, shift: 0, R: { w: 0, g: .28 }, L: { w: 0, g: .28 } }]])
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
            [.75, { look, lean: .05, twist: 0, crouch: 0, tilt: lean, shift: lean, R: { w: 0, g: .34 }, L: { w: 0, g: .3 } }],
          ]
          if (seconds > 1.3) {
            const ahead = v(-Math.sin(spot.yaw), 0, -Math.cos(spot.yaw)), right = v(Math.cos(spot.yaw), 0, -Math.sin(spot.yaw))
            const put = (x: number, y: number, z: number) => v(spot.x, y, spot.z).addScaledVector(right, x).addScaledVector(ahead, z)
            if (habit++ % 2) {
              // Strokes his chin while he thinks.
              const chin = { at: put(.035, 1.4, .17), f: right.clone().negate().add(v(0, .9, 0)), n: ahead.clone().negate(), g: .45, w: 1 }
              keys.push([1.5, { R: chin, tilt: .08, live: 1 }], [1.9, { R: { at: put(.03, 1.38, .17) } }], [2.3, { R: { at: put(.035, 1.4, .17) } }],
                [3.1, { R: { w: 0, g: .34 }, tilt: 0, live: 0 }])
            } else {
              // Rubs his hands together.
              const palm = (s: number, up: number) => ({ at: put(s * .022, 1.05 + up, .27), f: ahead.clone().addScaledVector(right, -s * .35), n: right.clone().multiplyScalar(-s), g: .18, w: 1 })
              keys.push([1.4, { R: palm(1, 0), L: palm(-1, 0) }], [1.7, { R: palm(1, .025), L: palm(-1, -.02) }], [2.0, { R: palm(1, -.02), L: palm(-1, .025) }],
                [2.3, { R: palm(1, .012), L: palm(-1, -.01) }], [3.1, { R: { w: 0, g: .34 }, L: { w: 0, g: .3 } }])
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
    const box = v(2.89, 1.17, 1.54)
    const up = matchHome.clone().add(v(0, .016, 0))
    const holdBox = { at: box.clone().add(v(-.016, 0, 0)), f: v(.35, 0, -1), n: v(1, 0, 0), g: .55, w: 1 }
    const inBox = v(-.75, -.2, -.65), flat = v(0, -1, 0)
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
      [6.3, { L: { at: v(2.83, 1.08, 1.6) } }],
      // Carry it gently to the wick, leaning in.
      [6.9, { R: lifted, look: wick, lean: .2, twist: .1 }],
      [7.6, { R: toWick, lean: .3, crouch: .03 }],
      // A steady hand with a small tremor while the wick takes.
      [8.0, { R: { at: toWick.at!.clone().add(v(.004, .003, 0)) } }],
      [8.35, { R: toWick, look: wick.clone().add(v(0, .03, 0)), tilt: .08 }],
      [8.7, { R: { at: toWick.at!.clone().add(v(-.003, -.002, .002)) } }],
      [8.9, { R: toWick }],
      [9.5, { R: lifted, lean: .14, crouch: 0, twist: .04 }],
      [9.68, { R: shake(.05, .045), tilt: 0 }],
      [9.82, { R: shake(-.045, -.04) }],
      [9.96, { R: shake(.038, .03) }],
      [10.1, { R: shake(-.022, -.016) }],
      [10.35, { R: shake(0, 0), look: v(3.16, 1.14, 1.5) }],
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

  // Take a thing off the shelf, look at it with both hands and set it back exactly where it was.
  function inspect(thing: T.Object3D, home: T.Vector3, view: T.Vector3, low: number, lean: number, half: number, bottle: boolean, stood: T.Vector3): Step {
    // While he reads it he turns from the shelf toward the light from the lane.
    const TURN = .42
    const round = (p: T.Vector3) => p.clone().sub(stood).applyAxisAngle(T.Object3D.DEFAULT_UP, TURN).add(stood)
    const spin = (d: T.Vector3) => d.applyAxisAngle(T.Object3D.DEFAULT_UP, TURN)
    view = round(view)
    const side = home.clone().add(v(.047, -.002, .006))
    const grasp = { at: side, f: v(-.25, .05, -1), n: v(-1, 0, 0), g: .55, w: 1 }
    const out = { ...grasp, at: side.clone().add(v(0, .025, .11)) }
    const read = { at: view, f: spin(v(-.75, .15, -.65)), n: spin(v(-.65, .05, .75)), g: .55, w: 1 }
    // Where the thing is when the right hand has taken it to a pose.
    const centre = (p: { at: T.Vector3, f: T.Vector3, n: T.Vector3 }) => home.clone().sub(side)
      .applyQuaternion(grip.facing('R', p.f, p.n).multiply(grip.facing('R', grasp.f, grasp.n).invert())).add(p.at)
    // The left palm up under its foot.
    const under = (p: { at: T.Vector3, f: T.Vector3, n: T.Vector3 }, drop = 0) => {
      const c = centre(p), axis = v(0, 1, 0).applyQuaternion(grip.facing('R', p.f, p.n).multiply(grip.facing('R', grasp.f, grasp.n).invert()))
      const down = axis.y < 0 ? axis : axis.clone().negate()
      return { at: c.addScaledVector(down, half + (bottle ? -.002 : .008) + drop), f: spin(v(.75, .1, -.65)), n: down.negate(), g: .24, w: 1 }
    }
    // A tin is rolled to its end; a bottle is tipped up to the light and given two small shakes.
    const turned = bottle
      ? { at: view.clone().add(v(.02, .09, .05)), f: spin(v(-.8, .1, -.55)), n: spin(v(-.45, .5, .74)), g: .55, w: 1 }
      : { at: view.clone().add(v(0, .04, 0)), f: spin(v(-.75, .15, -.65)), n: spin(v(-.25, .9, .35)), g: .52, w: 1 }
    const near = { ...read, at: view.clone().add(v(-.012, .022, .045)) }
    const eyes = centre(read)
    const beats: [number, Key][] = bottle ? [
      [4.3, { R: turned, L: under(turned, .012), look: centre(turned), tilt: -.14, lean: .03 }],
      [5.2, { tilt: -.18, look: centre(turned).add(v(.02, -.03, 0)) }],
      [5.45, { R: { ...turned, at: turned.at.clone().add(v(0, -.028, 0)) }, L: under(turned, .015) }],
      [5.65, { R: turned }],
      [5.85, { R: { ...turned, at: turned.at.clone().add(v(0, -.022, 0)) } }],
      [6.05, { R: turned }],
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
      [.55, { look: home, shift: .022, lean: lean * .35, L: { w: 0, g: .34 } }],
      [1.25, { R: { ...grasp, at: side.clone().add(v(.04, .014, .075)), g: .08 }, lean, crouch: low, shift: .035 }],
      [1.7, { R: { ...grasp, at: side.clone().add(v(.008, 0, .008)), g: .1 } }],
      [1.95, { R: grasp }],
      [2.15, {}],
      [2.75, { R: out, shift: .01 }],
      [3.5, { R: read, L: under(read, .03), look: eyes, lean: .07, crouch: 0, tilt: .07, shift: -.028, twist: TURN, live: 1 }],
      [3.75, { L: under(read) }],
      ...beats,
      [8.2, { smile: .05 }],
      [8.55, { L: under(read, .05) }],
      [9.05, { R: out, L: { w: 0, g: .34 }, look: home, twist: 0, live: 0, tilt: 0, lean, crouch: low, shift: .028 }],
      [9.6, { R: grasp }],
      [9.8, {}],
      [10.05, { R: { ...grasp, g: .1 } }],
      [10.4, { R: { ...grasp, at: side.clone().add(v(.045, .014, .085)) }, look: home.clone().add(v(.25, -.1, 0)) }],
      [11.3, { R: { w: 0, g: .34 }, lean: .05, crouch: 0, shift: 0 }],
    ], [[1.95, () => grab('R', thing)], [9.8, () => release(thing, home)]])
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
        else for (const side of sides) now[side].w = T.MathUtils.damp(now[side].w, 0, 3, dt)
        now.twist = T.MathUtils.damp(now.twist, want, 2.5, dt)
        nodding = T.MathUtils.damp(nodding, chat.speaking === 'keeper' ? 1 : 0, 4, dt)
        // Stressed words get a dip of the head; listening gets an ear turned to her.
        extra.nod = nodding * .055 * Math.max(0, Math.sin(t * 7.3)) * (.6 + .4 * Math.sin(t * 1.9))
        if (chat.speaking === 'mei') now.tilt = T.MathUtils.damp(now.tilt, .11, 2.5, dt)
        if (!gesture) now.look = eyes
        if (chat.speaking) return false
        if ((gap -= dt) > 0) return false
        // She has walked off: let it drop.
        if (Math.hypot(she.x - spot.x, she.z - spot.z) > 3.4 || line > 6) { extra.nod = 0; return true }
        chat.say(line)
        const keeper = line % 2 === 0
        const yaw = spot.yaw + now.twist
        const ahead = v(-Math.sin(yaw), 0, -Math.cos(yaw)), right = v(Math.cos(yaw), 0, -Math.sin(yaw))
        const put = (x: number, y: number, z: number) => v(spot.x, y, spot.z).addScaledVector(right, x).addScaledVector(ahead, z)
        const open = (s: number, x: number, y: number, z: number) =>
          ({ at: put(s * x, y, z), f: ahead.clone().addScaledVector(right, s * .45), n: v(0, 1, 0), g: .1, w: 1 })
        const away = { R: { w: 0, g: .34 }, L: { w: 0, g: .34 } }
        if (line === 2) gesture = act([
          // Toward the meter out in the lane, then back to her.
          [.5, { look: v(1.25, 1.75, 4.38), shift: -.035 }],
          [1.0, { R: { at: put(.3, 1.2, .22), f: v(-.75, .15, 1), n: v(-.3, .9, .2), g: .15, w: 1 }, tilt: -.05 }],
          [1.6, {}],
          [2.3, { look: eyes, ...away, lean: .1 }],
          [3.0, { R: open(1, .22, 1.06, .26), shift: .02 }],
          [3.9, { ...away, lean: .05, tilt: 0 }],
        ])
        else if (line === 4) gesture = act([
          // A shrug with both palms up, then an easy smile.
          [.3, { look: eyes, lean: .02, shift: .03 }],
          [.75, { R: open(1, .3, 1.11, .17), L: open(-1, .3, 1.11, .17), tilt: .16, lean: -.02 }],
          [1.25, { R: open(1, .32, 1.14, .17), L: open(-1, .32, 1.14, .17) }],
          [2.3, { ...away, tilt: -.06, lean: .08, smile: .45 }],
          [3.0, { look: v(1.3, 1.5, 1.4), shift: -.02, tilt: 0 }],
          [3.7, { look: eyes, smile: .25 }],
        ])
        else if (line === 6) gesture = act([
          [.45, { look: wick, lean: .1, shift: .025 }],
          [.9, { R: { at: put(.2, 1.08, .3), f: ahead.clone().add(v(0, .5, 0)), n: ahead.clone().negate(), g: .2, w: 1 } }],
          [1.2, { R: { at: put(.2, 1.06, .33) } }],
          [1.9, { look: eyes, ...away, smile: .4, tilt: .06 }],
          [2.3, { lean: .14 }],
          [2.7, { lean: .07 }],
          [3.6, { smile: .2, tilt: 0, lean: .05 }],
        ])
        else gesture = act([
          // Listening: he settles onto the other leg.
          [.9, { look: eyes, shift: line === 3 ? -.03 : .03, lean: line === 5 ? .14 : .08, ...away, smile: line === 5 ? .3 : .05 }],
          [1.7, {}],
        ])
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
    bones.hips.position.set(shift, stand + (gait.bob + .012 - .034 * spread * spread) * w - now.crouch - .006 * Math.abs(shift) / .04, now.lean * .09)
    bones.hips.rotation.set(0, (lead[1] - lead[0]) * .16 * w, gait.roll * w - shift * .5)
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
    bones.torso.rotation.set(-(now.lean + (gait.lean + .06) * w) + breath * .016, now.twist + gait.twist * w + (lead[0] - lead[1]) * .34 * w,
      -gait.roll * w * .6 + bones.hips.rotation.z * -.8)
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
    const turn = T.MathUtils.damp(head.yaw, T.MathUtils.clamp(yaw + idle.yaw, -1.2, 1.2), 7, dt)
    head.yaw += T.MathUtils.clamp(turn - head.yaw, -2.1 * dt, 2.1 * dt)
    head.pitch = T.MathUtils.damp(head.pitch, pitch + idle.pitch - extra.nod * 3 - .012 * breath, 9, dt)
    bones.neck.rotation.copy(euler.set(head.pitch * .4, head.yaw * .4, now.tilt * .4))
    bones.head.rotation.copy(euler.set(head.pitch * .6, head.yaw * .6, now.tilt * .6))
    model.updateMatrixWorld(true)
    const facing = spot.yaw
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
      rest0.lerp(joint, .15 * w).applyAxisAngle(T.Object3D.DEFAULT_UP, facing).add(shoulder)
      const amount = ease(h.w)
      grip.facing(side, h.f, h.n, turnTo)
      // The rest point is where the wrist goes; the hand target is where the palm goes.
      joint.copy(grip.centre(side)).applyQuaternion(turnTo).multiplyScalar(amount)
      palm.lerpVectors(rest0, h.at, amount)
      if (amount < 1) palm.addScaledVector(v(0, -.07, 0), 1 - amount)
      // A hand held in the air is never dead still: it rides his breath, both hands together.
      palm.addScaledVector(joint.set(.004 * Math.sin(time * 1.1) + .002 * Math.sin(time * 2.9), .005 * breath, .003 * Math.sin(time * .8 + 1)), now.live * amount)
      joint.copy(grip.centre(side)).applyQuaternion(turnTo).multiplyScalar(amount)
      // Elbows stay wide of the chest, and turn with it.
      elbow.set(s * (.42 + .4 * amount * now.live), -.7, .65 - .25 * amount * now.live).applyAxisAngle(T.Object3D.DEFAULT_UP, facing + now.twist)
      grip.place(side, palm, turnTo, amount, elbow)
      const g = h.g + .07 * Math.sin(time * .6 + s * 2) * Math.sin(time * 1.3 + s) * (1 - amount)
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
  // Capture scripts read what he is doing.
  if (import.meta.env.DEV) scene.userData.keung = () => step?.name ?? (step ? 'act' : 'none')
  return { update, clear }
}
