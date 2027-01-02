// Checks engine/worn.ts: hair and cloth keep their length, stay out of the body, blow in wind, trail a runner,
// jump at a blow and settle again. Also times it. Run: node --experimental-strip-types tools/scene-checks/check-worn.mjs
import { lock, panel, together, sway, knock } from '../../engine/worn.ts'

const head = { ax: 0, ay: 1.6, az: 0, bx: 0, by: 1.6, bz: 0, r: .1 }
const chest = { ax: 0, ay: 1.05, az: 0, bx: 0, by: 1.4, bz: 0, r: .15 }
function person() {
  const parts = []
  // Forty locks from the sides and back of the head, each about 20 cm long, hanging clear of the head and
  // ending above the shoulders.
  for (let k = 0; k < 40; k++) {
    const turn = Math.PI * (.1 + .8 * k / 39) + Math.PI, up = .25 * ((k * 7) % 10) / 10
    const root = [Math.cos(turn) * .1 * Math.cos(up), 1.6 + .1 * Math.sin(up), Math.sin(turn) * .1 * Math.cos(up)]
    parts.push(lock(root, [root[0] * 1.6, root[1] - .18, root[2] * 1.6], 7, .3))
  }
  // An apron: 20 by 20 points, 40 cm square, hanging in front of the chest.
  parts.push(panel([-.2, 1.3, .16], [.4, 0, 0], [0, -.4, 0], 20, 20, .25))
  return together(parts)
}
const fails = []
const check = (name, ok, detail) => { console.log((ok ? 'pass' : 'FAIL') + '  ' + name + '  ' + detail); if (!ok) fails.push(name) }
const run = (w, seconds, weather, move) => { for (let f = 0; f < seconds * 60; f++) { move?.(f / 60); sway(w, 1 / 60, [head, chest], { time: f / 60, ...weather }) } }
const stretch = w => { let most = 0; for (let k = 0; k < w.lengths.length; k++) { const a = w.links[k * 2] * 3, b = w.links[k * 2 + 1] * 3; most = Math.max(most, Math.abs(Math.hypot(w.at[a] - w.at[b], w.at[a + 1] - w.at[b + 1], w.at[a + 2] - w.at[b + 2]) / w.lengths[k] - 1)) } return most }
const inside = w => { let deep = 0; for (let i = 0; i < w.count; i++) { if (!w.reach[i]) continue; for (const c of [head, chest]) { const t = Math.min(1, Math.max(0, (w.at[i * 3 + 1] - c.ay) / Math.max(1e-9, c.by - c.ay))); deep = Math.max(deep, c.r - Math.hypot(w.at[i * 3] - c.ax, w.at[i * 3 + 1] - c.ay - (c.by - c.ay) * t, w.at[i * 3 + 2] - c.az)) } } return deep }
const beyond = w => { let most = 0; for (let i = 0; i < w.count; i++) most = Math.max(most, Math.hypot(w.at[i * 3] - w.home[i * 3], w.at[i * 3 + 1] - w.home[i * 3 + 1], w.at[i * 3 + 2] - w.home[i * 3 + 2]) - w.reach[i]); return most }
const meanX = w => { let s = 0, n = 0; for (let i = 0; i < w.count; i++) if (w.reach[i] > .05) { s += w.at[i * 3] - w.home[i * 3]; n++ } return s / n }
const finite = w => w.at.every(Number.isFinite)

const w = person()
run(w, 5)
const still = w.at.slice()
check('at rest: links keep their length', stretch(w) < .05, (stretch(w) * 100).toFixed(1) + ' % longest stretch')
check('at rest: nothing inside the body', inside(w) < .002, (inside(w) * 1000).toFixed(2) + ' mm deepest')
run(w, 3, { wind: [12, 0, 0] })
const blown = meanX(w)
check('storm: loose points lean downwind', blown > .03, (blown * 100).toFixed(1) + ' cm mean lean')
check('storm: nothing leaves its reach', beyond(w) < .001 && finite(w), (beyond(w) * 1000).toFixed(2) + ' mm past reach')
check('storm: nothing inside the body', inside(w) < .002, (inside(w) * 1000).toFixed(2) + ' mm deepest')
run(w, 4)
let apart = 0; for (let i = 0; i < w.at.length; i++) apart = Math.max(apart, Math.abs(w.at[i] - still[i]))
check('after the storm: settles back', apart < .02, (apart * 1000).toFixed(1) + ' mm from where it hung')
// Running: the wearer moves at 4 m/s along x for two seconds.
const start = w.home.slice()
let trail = 0
run(w, 2, {}, t => { for (let i = 0; i < w.count; i++) w.home[i * 3] = start[i * 3] + 4 * t; head.ax = head.bx = chest.ax = chest.bx = 4 * t; trail = Math.min(trail, meanX(w)) })
check('running: loose points trail behind', trail < -.01, (trail * 100).toFixed(1) + ' cm furthest mean trail')
check('running: links keep their length', stretch(w) < .08, (stretch(w) * 100).toFixed(1) + ' % longest stretch')
run(w, 2)
knock(w, [0, 0, -3], 1 / 60)
let jumped = 0
for (let f = 0; f < 20; f++) { sway(w, 1 / 60, [head, chest]); for (let i = 0; i < w.count; i++) jumped = Math.max(jumped, Math.abs(w.at[i * 3 + 2] - w.home[i * 3 + 2] - (still[i * 3 + 2] - start[i * 3 + 2]))) }
check('a blow: the piece jumps', jumped > .02, (jumped * 100).toFixed(1) + ' cm furthest')
run(w, 3)
check('a blow: settles and stays whole', stretch(w) < .05 && finite(w) && inside(w) < .002, (stretch(w) * 100).toFixed(1) + ' % stretch')

// With gravity off, only the lock's own stiffness can return it to its rest direction.
const tied = together([lock([.5, 1.5, 0], [.5, 1.3, 0], 7, .15)])
const bend = () => Math.abs(tied.at.at(-3) - tied.home.at(-3))
const shape = { stiffness: 46, gravity: 0, drag: .072 }
run(tied, 1, { ...shape, wind: [8, 0, 0] })
const tipShift = bend()
run(tied, 3, shape)
check('tied hair bends and recovers', tipShift > .03 && bend() < .002 && stretch(tied) < .05,
  (tipShift * 1000).toFixed(1) + ' mm in wind, ' + (bend() * 1000).toFixed(2) + ' mm after')

// Speed: forty people at once, each with 320 hair points and a 400-point apron.
const crowd = Array.from({ length: 40 }, person)
for (let f = 0; f < 30; f++) for (const p of crowd) sway(p, 1 / 60, [head, chest])
const t0 = performance.now()
for (let f = 0; f < 300; f++) for (const p of crowd) sway(p, 1 / 60, [head, chest], { time: f / 60, wind: [3, 0, 1] })
const each = (performance.now() - t0) / 300
console.log('speed  ' + crowd[0].count + ' points and ' + crowd[0].lengths.length + ' links a person: ' + (each / 40).toFixed(3) + ' ms a person a frame, ' + each.toFixed(2) + ' ms for forty')
if (fails.length) { console.log('FAILED: ' + fails.join('; ')); process.exit(1) }
console.log('all checks pass')
