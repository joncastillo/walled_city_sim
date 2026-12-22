// What Mei's mother does while she reads. The moves are NVIDIA MotionBricks clips at 30 Hz, made by
// tools-project/mum-motion.py. Each starts and ends in the reading pose, with still reading between.
import clips from '../../../../../components/characters/people/mum-idle.json'

// The order she does them in, and the quiet seconds before each.
const order = [['page', 4], ['window', 6], ['page', 5], ['neck', 7], ['page', 4], ['hair', 5], ['page', 6], ['stretch', 5]] as const
// Hands travel further than the model's own where they must reach her neck or ear.
const reach: Record<string, number> = { neck: 1.5, hair: 1.6 }
const length = (name: keyof typeof clips) => clips[name].length / 30
const cycle = order.reduce((sum, [name, rest]) => sum + rest + length(name), 0)
const still = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]

export type Idle = {
  lean: number, turn: number, nod: number, look: number,
  left: [number, number, number], right: [number, number, number],
  // How far a page has gone over, from 0 to 1, while she turns one.
  page: number | null,
}

export function mumIdle(time: number, weight: number): Idle {
  let t = time % cycle, frame = still, page: number | null = null, gain = 1
  for (const [name, rest] of order) {
    if (t < rest) break
    t -= rest
    if (t < length(name)) {
      const clip = clips[name], at = t * 30, i = Math.min(clip.length - 2, Math.floor(at))
      frame = clip[i].map((v, c) => v + (clip[i + 1][c] - v) * (at - i))
      gain = reach[name] ?? 1
      // The leaf goes over while her hand crosses.
      if (name === 'page' && weight > .5) {
        // Eased, and timed by the clip's length, so the leaf starts and lands gently.
        const s = Math.min(1, Math.max(0, (at / clip.length - .3) / .4))
        page = s * s * (3 - 2 * s)
      }
      break
    }
    t -= length(name)
  }
  const v = frame.map(x => x * weight)
  return { lean: v[0], turn: v[1], nod: v[2], look: v[3], left: [v[4] * gain, v[5] * gain, v[6] * gain], right: [v[7] * gain, v[8] * gain, v[9] * gain], page }
}
