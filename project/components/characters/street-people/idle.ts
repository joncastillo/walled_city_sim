import * as T from 'three'
import type { Person } from '../people'

// The small movements of someone who stays where they are: breathing, the weight going from one leg to the other,
// a look to the side, and for free hands now and then the time on the wrist. Every turn is laid on the pose the figure
// was given, worked out from the clock, so it never drifts. It runs only while the figure is drawn and near, and it
// moves nothing that holds, pushes or sits on something.
export type Stance = 'stand' | 'walk' | 'busy' | 'sit'

const reach = 20
const smooth = (t: number) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)
const chance = (seed: number, step: number) => { const v = Math.sin(seed * 127.1 + step * 311.7) * 43758.5453; return v - Math.floor(v) }

export type IdleCue = (person: Person, time: number) => void

export function idle(body: Person, stance: Stance, seed: number, cue?: IdleCue, feet?: () => void) {
  const { bones, model } = body
  let carrier: T.Mesh | undefined
  model.traverse(part => { if (!carrier && part instanceof T.SkinnedMesh && part.name.endsWith('Top')) carrier = part })
  // A jacket takes the place of the shirt.
  carrier ??= model.getObjectByName('jacket') as T.Mesh | undefined
  if (!carrier) return
  const moved = ['hips', 'torso', 'head', 'hipL', 'hipR', 'armL', 'armR', 'elbowL', 'elbowR'] as const
  const rest = Object.fromEntries(moved.map(j => [j, bones[j].rotation.clone()])) as Record<typeof moved[number], T.Euler>
  const middle = bones.hips.position.x, phase = chance(seed, 1) * 100
  const period = 7 + chance(seed, 2) * 6, gaze = 3.5 + chance(seed, 3) * 4
  const set = (joint: typeof moved[number], x = 0, y = 0, z = 0) => {
    const from = rest[joint]
    bones[joint].rotation.set(from.x + x, from.y + y, from.z + z)
  }
  // Where the head is turned in one stretch of time: ahead as often as not.
  const look = (step: number) => chance(seed, step + 11) < .45 ? 0 : (chance(seed, step + 23) - .5) * .9
  let last = 0
  const before = carrier.onBeforeRender
  carrier.onBeforeRender = function (...args) {
    before.apply(this, args)
    const now = performance.now() / 1000
    if (now - last < .008) return
    const eye = args[2].matrixWorld.elements, here = model.matrixWorld.elements
    if ((eye[12] - here[12]) ** 2 + (eye[14] - here[14]) ** 2 > reach * reach) return
    const t = now + phase
    last = now
    // Changing the morph weights during a draw could drop the head for
    // one frame. Set them for the next frame once this draw has finished.
    if (!body.talking) queueMicrotask(() => body.updateFace(t))
    const breath = Math.sin(t * 1.55)
    const step = Math.floor(t / gaze), into = smooth((t / gaze - step) * gaze / .9)
    const yaw = look(step - 1) + (look(step) - look(step - 1)) * into
    set('head', breath * .008 + Math.sin(t * .63) * .025, yaw, Math.sin(t * .37) * .02)
    if (stance === 'busy' || stance === 'sit') set('torso', breath * .004, 0, 0)
    else {
      // A planted pose holds its footprints. Other poses keep their existing tilt.
      const lean = Math.tanh(2.6 * Math.sin(t * Math.PI * 2 / period)), shift = lean * (stance === 'walk' ? .008 : .022)
      bones.hips.position.x = middle + shift
      if (feet) feet()
      else {
        const tilt = Math.asin(shift / .86)
        set('hips', 0, 0, -shift)
        set('hipL', 0, 0, shift - tilt)
        set('hipR', 0, 0, shift - tilt)
      }
      set('torso', breath * .009, yaw * .1, shift * 1.5)
      const sway = Math.sin(t * .9) * .02
      // Now and then a free hand comes up and the head goes down to it.
      const often = 17 + chance(seed, 5) * 16, at = t % often
      const check = stance === 'stand' && seed % 3 === 0 ? smooth(at / .9) * smooth((3.4 - at) / .9) : 0
      // The upper arm twists so that the bent forearm crosses in front of the chest.
      set('armL', sway + check * .12, -check * .8, check * .04)
      set('elbowL', check * 1.45, 0, 0)
      set('armR', -sway, 0, 0)
      set('elbowR', Math.max(0, sway), 0, 0)
      if (check) { bones.head.rotation.x -= check * .32; bones.head.rotation.y += check * (.2 - yaw) }
    }
    cue?.(body, now)
  }
}
