// Where the barber sets his shoes on a walk. The baked clips (salon-walks.json) carry the body's path well, but
// turning round the chair their feet straddle most of a metre and pass through each other. So only the feet are
// planned again here, under the same body: one shoe in the air at a time and short steps. Each walk is planned
// several ways, and the plan whose shoes, as salon-steps.ts draws them, keep best clear of each other is kept.
// Rows are laid out as in the clips.
import { ease } from '../../../../components/characters/people/pose'
import { stepsAt } from './salon-steps'

type Spot = [number, number]
// One way of stepping: frames (at 30 a second) a shoe is in the air and both are down between steps, how far ahead
// of the landing a step aims, the ankles' least distance side by side (metres), and how far round the standing
// shoe a swing bows.
type Gait = { swing: number, rest: number, lead: number, apart: number, clear: number }

// Half the distance between the ankles standing, as in the clips.
const HALF = .11
// A shoe further than this from its place under the body wants a step (metres).
const SLACK = .07
// At each landing the shoes are never further apart than these.
const WIDE = .34, STRIDE = .28, SPREAD = .4
// A shoe from the ankle: back to the heel, on to the toe, and half its width. MARGIN is wanted between two shoes.
const HEEL = -.025, TOE = .155, HALF_WIDE = .048, MARGIN = .008
// The highest the ankle rises in a step, and the furthest a shoe should travel in one frame (metres).
const LIFT = .034, BRISK = .085
// The height of the ankle above the floor, as far as judging a plan needs it.
const ANKLE = .09

const GAITS: Gait[] = [11, 9, 8, 7].flatMap(swing => [4, 2, 6].flatMap(lead => [1, 0].flatMap(rest =>
  [.19, .14].flatMap(apart => [.15, .22].map(clear => ({ swing, rest, lead, apart, clear }))))))

// A shoe's place under the body in one row; side is -1 left, 1 right.
function home(row: number[], side: number): Spot {
  return [row[0] + side * HALF * Math.cos(row[2]), row[1] - side * HALF * Math.sin(row[2])]
}
const apart = (p: Spot, q: Spot) => Math.hypot(p[0] - q[0], p[1] - q[1])
const clamp = (x: number, low: number, high: number) => Math.max(low, Math.min(high, x))

// The clip with its feet (columns 4 to 9: left a, b, lift, right a, b, lift) planned one way.
function plan(clip: number[][], gait: Gait) {
  const { swing, rest, lead } = gait, last = clip.length - 1
  const down: Spot[] = [home(clip[0], -1), home(clip[0], 1)]
  let step: { foot: number, start: number, from: Spot, to: Spot, out: Spot } | null = null
  let landed = -rest, moved = 1

  return clip.map((row, i) => {
    if (step && i >= step.start + swing) {
      down[step.foot] = step.to
      moved = step.foot
      landed = i
      step = null
    }
    if (!step && i - landed >= rest && i + swing <= last) {
      // Over the last three steps both shoes come right home.
      const ending = i >= last - 3 * (swing + rest) - 4
      const then = clip[ending ? last : Math.min(last, i + swing + lead)]
      const want = [-1, 1].map((side, k) => apart(down[k], home(then, side)))
      // The feet take turns unless the other one is clearly further behind.
      const other = 1 - moved, slack = ending ? .005 : SLACK
      const foot = want[moved] > want[other] + .12 ? moved : want[other] > slack ? other : moved
      if (want[foot] > slack) {
        const side = foot ? 1 : -1, stay = down[1 - foot], aim = home(then, side)
        // The body's right and ahead on the floor.
        const rx = Math.cos(then[2]), rz = -Math.sin(then[2]), fx = rz, fz = -rx
        let to = aim
        if (!ending || apart(aim, stay) < gait.apart) {
          // Measured from the standing shoe: out to this foot's own side, and ahead or behind.
          const dx = aim[0] - stay[0], dz = aim[1] - stay[1]
          const out = clamp((dx * rx + dz * rz) * side, gait.apart, WIDE), along = clamp(dx * fx + dz * fz, -STRIDE, STRIDE)
          const shorten = Math.min(1, SPREAD / Math.hypot(out, along))
          to = [stay[0] + (side * rx * out + fx * along) * shorten, stay[1] + (side * rz * out + fz * along) * shorten]
        }
        step = { foot, start: i, from: down[foot], to, out: [side * rx, side * rz] }
      }
    }
    const feet = down.map(([a, b]) => [a, b, 0])
    if (step && i > step.start) {
      const { foot, start, from, to, out } = step, u = (i - start) / swing, stay = down[1 - foot]
      // Where the straight line would clip the standing shoe, the swing bows out round it.
      const dx = to[0] - from[0], dz = to[1] - from[1], long = dx * dx + dz * dz
      const near = long ? clamp(((stay[0] - from[0]) * dx + (stay[1] - from[1]) * dz) / long, 0, 1) : 0
      const bow = Math.max(0, gait.clear - apart(stay, [from[0] + dx * near, from[1] + dz * near])) * Math.sin(Math.PI * u)
      // The shoe is off the floor before it travels and has stopped before it lands.
      const go = ease(clamp((u - .05) / .9, 0, 1))
      feet[foot] = [from[0] + dx * go + out[0] * bow, from[1] + dz * go + out[1] * bow,
        Math.min(LIFT, .014 + .1 * Math.sqrt(long)) * Math.sin(Math.PI * u) ** 1.5]
    }
    return [...row.slice(0, 4), ...feet[0], ...feet[1], ...row.slice(10)]
  })
}

// How bad a plan looks: shoes overlapping most of all, then a finish off the mark, a wide straddle, a shoe that
// whips across the floor and needless steps. Judging stops once a plan is already worse than limit.
function fault(made: number[][], clip: number[][], limit: number) {
  const end = made[made.length - 1], want = clip[clip.length - 1]
  let bad = [4, 5, 7, 8].reduce((sum, column) => sum + 1000 * Math.abs(end[column] - want[column]), 0)
  made.forEach((row, i) => { if (i && ((row[6] > 0 && !made[i - 1][6]) || (row[9] > 0 && !made[i - 1][9]))) bad += .02 })
  let before: { a: number, b: number }[] | null = null
  for (let i = 0; i < made.length && bad < limit; i++) {
    const row = made[i]
    const steps = stepsAt(made, i / 30, ANKLE)
    const [p, q] = ([['L', 4], ['R', 7]] as const).map(([foot, column]) => {
      const step = steps[foot], a = row[column] + step.a, b = row[column + 1] + step.b
      const x = -Math.sin(step.yaw), z = -Math.cos(step.yaw)
      return { a: a + x * HEEL, b: b + z * HEEL, x, z, ankle: { a, b } }
    })
    const now = [p.ankle, q.ankle]
    if (before) for (const k of [0, 1]) bad += 3 * Math.max(0, Math.hypot(now[k].a - before[k].a, now[k].b - before[k].b) - BRISK)
    before = now
    let near = Infinity
    for (let j = 0; j <= 6; j++) for (let k = 0; k <= 6; k++) {
      const s = (TOE - HEEL) * j / 6, t = (TOE - HEEL) * k / 6
      near = Math.min(near, Math.hypot(p.a + p.x * s - q.a - q.x * t, p.b + p.z * s - q.b - q.z * t))
    }
    bad += 100 * Math.max(0, MARGIN + 2 * HALF_WIDE - near) + Math.max(0, Math.hypot(row[4] - row[7], row[5] - row[8]) - SPREAD)
  }
  return bad
}

// The clip with its feet planned afresh.
export function footfalls(clip: number[][]) {
  let best = clip, least = Infinity
  for (const gait of GAITS) {
    const made = plan(clip, gait), bad = fault(made, clip, least)
    if (bad < least) { least = bad; best = made }
  }
  return best
}
