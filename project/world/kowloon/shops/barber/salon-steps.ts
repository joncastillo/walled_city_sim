// How the barber's shoes meet the floor on a walk. The clips give ankle places and lift but no turn for the shoe,
// so a shoe turned with the body spins where it stands. Here a planted shoe keeps the way it was set down, turns
// on its ball only when the body has gone further round than a leg can twist, and rolls from heel to toe.
import { ease } from '../../../../components/characters/people/pose'

// One foot in one frame: moved by a, rise and b metres from the clip's ankle, turned to yaw, heel up by pitch
// radians (toe up when negative).
export type Step = { a: number, rise: number, b: number, yaw: number, pitch: number }

// Ankle to the ball of the foot and to the back of the heel, along the floor.
const BALL = .11, HEEL = .05
// The leg twists freely this far from the hips, and never further than this (radians).
const FREE = .5, MOST = .85
// Heel up as the shoe leaves, toe up as it lands (radians), and the frames each takes on the floor.
const PUSH = .42, STRIKE = .2, LEAVE = 8, LAND = 5
// The heel also comes up this far while a planted shoe is being turned round.
const PIVOT = .14

// Where the ankle goes, forward and up, when the shoe tips on its ball (heel up) or on its heel (toe up).
function tipped(pitch: number, height: number) {
  const s = Math.sin(Math.abs(pitch)), c = 1 - Math.cos(pitch)
  return pitch >= 0 ? { ahead: BALL * c + height * s, rise: BALL * s - height * c }
    : { ahead: -HEEL * c - height * s, rise: HEEL * s - height * c }
}

// A clip row holds the body's yaw at 2 and, from column, a foot's a, b and lift. height is the ankle above the floor.
function foot(clip: number[][], column: number, height: number): Step[] {
  const n = clip.length, up = (i: number) => clip[i][column + 2] > 0
  // Stretches on the floor. A touch too brief to read is part of the step around it.
  const runs: [number, number][] = []
  for (let i = 0; i < n; i++) {
    if (up(i)) continue
    const from = i
    while (i + 1 < n && !up(i + 1)) i++
    if (i - from >= 3 || from === 0 || i === n - 1) runs.push([from, i])
  }
  // A sideways shuffle stays low. Going backwards he leaves on the heel and takes weight on the forefoot.
  // Measure along each shoe separately because it can turn in the air.
  const facing = runs.map(([from, to], k) => clip[k === 0 ? 0 : k === runs.length - 1 ? n - 1 : (from + to) >> 1][2])
  const rolls = runs.slice(1).map(([from], k) => {
    const to = clip[from], was = clip[runs[k][1]]
    const dx = to[column] - was[column], dz = to[column + 1] - was[column + 1]
    const along = (yaw: number) => Math.max(-1, Math.min(1, -(dx * Math.sin(yaw) + dz * Math.cos(yaw)) / .2))
    const push = along(facing[k]), strike = along(facing[k + 1])
    return { leave: push * (push > 0 ? PUSH : STRIKE), land: -strike * (strike > 0 ? STRIKE : PUSH) }
  })
  const out: Step[] = []
  // The shoe turned to yaw about its ball, having been set down facing hold, then tipped.
  const set = (hold: number, yaw: number, pitch: number): Step => {
    const tip = tipped(pitch, height), x = -Math.sin(yaw), z = -Math.cos(yaw)
    return { a: (-Math.sin(hold) - x) * BALL + x * tip.ahead, b: (-Math.cos(hold) - z) * BALL + z * tip.ahead, rise: tip.rise, yaw, pitch }
  }
  runs.forEach(([from, to], k) => {
    // The first and last stretches face as he stands there, so the walk joins the stance either side of it.
    const hold = facing[k]
    const before = rolls[k - 1]?.land ?? 0, after = rolls[k]?.leave ?? 0
    const land = before ? Math.min(LAND, (to - from) >> 1) : 0, leave = after ? Math.min(LEAVE, to - from - land) : 0
    for (let i = from; i <= to; i++) {
      const round = clip[i][2] - hold, far = Math.abs(round)
      const twist = far <= FREE ? far : FREE + (MOST - FREE) * (1 - Math.exp(-(far - FREE) / (MOST - FREE)))
      const yaw = far <= FREE ? hold : clip[i][2] - Math.sign(round) * twist
      let pitch = PIVOT * ease((far - FREE) / .4)
      if (land && i < from + land) pitch += before * (1 - ease((i - from) / land))
      if (leave && i > to - leave) pitch += after * ease((i - to + leave) / leave)
      out[i] = set(hold, yaw, pitch)
    }
  })
  // In the air: from the way the shoe left the floor to the way it comes down.
  for (let k = 1; k < runs.length; k++) {
    const from = runs[k - 1][1], to = runs[k][0], a = out[from], b = out[to]
    for (let i = from + 1; i < to; i++) {
      const u = (i - from) / (to - from), w = ease(u), mix = (x: number, y: number) => x + (y - x) * w
      // A shoe in the air keeps up with a body turning faster than its step.
      const body = clip[i][2], yaw = body - Math.max(-MOST, Math.min(MOST, body - mix(a.yaw, b.yaw)))
      out[i] = { a: mix(a.a, b.a), rise: mix(a.rise, b.rise), b: mix(a.b, b.b), yaw,
        pitch: a.pitch * (1 - ease(u / .6)) + b.pitch * ease((u - .5) / .5) }
    }
  }
  return out
}

const known = new WeakMap<number[][], { height: number, L: Step[], R: Step[] }>()
const between = (list: Step[], f: number, s: number, height: number): Step => {
  const x = list[f], y = list[f + 1], mix = (p: number, q: number) => p + (q - p) * s
  // A straight line between two ankle heights can dip below the arc of the rolling sole.
  const pitch = mix(x.pitch, y.pitch)
  const rise = Math.max(mix(x.rise, y.rise), tipped(pitch, height).rise)
  return { a: mix(x.a, y.a), rise, b: mix(x.b, y.b), yaw: mix(x.yaw, y.yaw), pitch }
}

// Both feet at t seconds into a walk clip baked at 30 frames a second.
export function stepsAt(clip: number[][], t: number, height: number) {
  let feet = known.get(clip)
  if (feet?.height !== height) known.set(clip, feet = { height, L: foot(clip, 4, height), R: foot(clip, 7, height) })
  const f = Math.max(0, Math.min(clip.length - 2, Math.floor(t * 30))), s = Math.max(0, Math.min(1, t * 30 - f))
  return { L: between(feet.L, f, s, height), R: between(feet.R, f, s, height) }
}
