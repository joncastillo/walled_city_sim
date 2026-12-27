// Measurable faults in one sampled loop of the salon (stage.ts gives the frames). Metres, room coordinates.
// Several come from the rounds it took to get the soy sauce handoff right: feet sliding instead of stepping,
// no weight shift before a step, a carried thing crossing the arm, shelf or back, elbows flipping, joints
// snapping between frames, things jumping into the hand and hands stopping short of what they hold.
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const len = a => Math.hypot(...a)
const mix = (a, b, t) => add(a, sub(b, a), t)

// [a0, a1, y0, y1, b0, b1]
const chair = a => [
  ['chair seat', [a - .25, a + .25, .4, .54, .72, 1.16]],
  ['chair back', [a - .26, a + .26, .55, 1.08, 1.12, 1.27]],
  ['chair left arm', [a - .37, a - .32, .43, .74, .68, 1.14]],
  ['chair right arm', [a + .32, a + .37, .43, .74, .68, 1.14]],
]
const BOXES = [
  ['counter', [0, 3.75, .56, .91, -.2, .335]], ['mirror wall', [-.2, 3.95, 0, 2.7, -.2, .02]],
  ['far wall', [0, .7, 0, 2.7, 2.5, 2.7]], ['west wall', [-.2, .01, 0, 2.7, 0, 2.5]],
  ...chair(1.036), ...chair(2.651),
]
// [a, b, radius, y0, y1]
const POSTS = [
  ['chair base', [1.036, .928, .2, 0, .42]], ['chair base', [2.651, .928, .2, 0, .42]],
  ['tray', [2.02, .8, .17, .93, 1.01]], ['tray pole', [2.02, .8, .025, 0, .93]], ['fan', [.32, 1.71, .17, 0, 1.3]],
  ['waiting chair', [1.92, 2.25, .24, 0, .8]], ['customer', [1.036, .87, .2, .55, 1.14]],
]
// How deep a sphere is inside a solid.
function depth(p, r, [, box], post) {
  if (post) {
    const [a, b, radius, y0, y1] = box
    const across = Math.hypot(p[0] - a, p[2] - b) - radius, high = Math.max(y0 - p[1], p[1] - y1)
    return r - (across < 0 && high < 0 ? Math.max(across, high) : Math.hypot(Math.max(0, across), Math.max(0, high)))
  }
  const out = [0, 1, 2].map(i => Math.max(box[i * 2] - p[i], p[i] - box[i * 2 + 1]))
  return r - (Math.max(...out) < 0 ? Math.max(...out) : len(out.map(d => Math.max(0, d))))
}
// The barber as fat line segments: [name, from, to, radius, part of an arm]
const BODY = [
  ['belly', 'hips', 'torso', .115], ['chest', 'torso', 'neck', .125],
  ['left thigh', 'hipL', 'kneeL', .065], ['right thigh', 'hipR', 'kneeR', .065],
  ['left shin', 'kneeL', 'ankleL', .045], ['right shin', 'kneeR', 'ankleR', .045],
  ['left upper arm', 'armL', 'elbowL', .04, 1], ['right upper arm', 'armR', 'elbowR', .04, 1],
  ['left forearm', 'elbowL', 'handL', .03, 1], ['right forearm', 'elbowR', 'handR', .03, 1],
]
const along = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n))

export function score({ frames, beats, targets }) {
  const worst = new Map()
  // Keep the worst frame of each kind of fault in each action.
  function note(kind, value, limit, i, detail = '') {
    if (!(value > limit)) return
    const f = frames[i], key = beats[f.beat].name + '|' + kind + '|' + detail
    const old = worst.get(key) ?? { action: beats[f.beat].name, fault: kind, where: detail, limit, value: 0, frames: 0 }
    old.frames++
    if (value > old.value) Object.assign(old, { value: +value.toFixed(3), at: +f.t.toFixed(2), loop: +(i / 30).toFixed(2) })
    worst.set(key, old)
  }
  const sole = Math.min(...frames.map(f => f.joints.ankleL[1]))
  const n = frames.length
  for (let i = 0; i < n; i++) {
    const f = frames[i], p = frames[(i + n - 1) % n], pp = frames[(i + n - 2) % n], j = f.joints
    // Feet: a shoe on the floor must not travel.
    for (const s of ['L', 'R']) {
      const now = j['ankle' + s], was = p.joints['ankle' + s]
      if (now[1] < sole + .006 && was[1] < sole + .006) note('planted foot slides (m a frame)', Math.hypot(now[0] - was[0], now[2] - was[2]), .006, i, s)
    }
    // Penetration of furniture, walls and the customer.
    for (const [name, from, to, r, arm] of BODY) for (const point of along(j[from], j[to], 6)) {
      for (const solid of BOXES) note('body inside furniture (m)', depth(point, r, solid), arm ? .025 : .02, i, name + ' in ' + solid[0])
      for (const solid of POSTS) note('body inside furniture (m)', depth(point, r, solid, true), arm ? .025 : .02, i, name + ' in ' + solid[0])
      if (arm) note('arm through the customer\'s head (m)', r + .085 - len(sub(point, f.client.head)), .02, i, name)
    }
    // Carried things: through furniture, or through the holder.
    if (f.broom) {
      const [foot, grip, top] = f.broom
      for (const point of along(add(foot, sub(grip, foot), .06), top, 14)) {
        for (const solid of BOXES) note('broom through furniture (m)', depth(point, .014, solid), .015, i, solid[0])
        for (const solid of POSTS) note('broom through furniture (m)', depth(point, .014, solid, true), .015, i, solid[0])
        for (const [name, from, to, r, arm] of BODY) if (!arm) for (const q of along(j[from], j[to], 6))
          note('broom through his own body (m)', r + .012 - len(sub(point, q)), .025, i, name)
      }
    }
    if (f.spray) for (const [name, from, to, r, arm] of BODY) if (!arm) for (const q of along(j[from], j[to], 6))
      note('bottle through his own body (m)', r + .03 - len(sub(f.spray, q)), .02, i, name)
    // Hands short of what they are meant to be on, or holding.
    if (!f.walking) for (const s of ['L', 'R']) note('hand short of its target (m)', len(sub(f.grip[s], f.aim[s])), .05, i, s)
    // Joints past what a person can do.
    const a = f.angles
    for (const s of ['L', 'R']) {
      note('elbow past its limit (rad)', a['elbow' + s], 2.55, i, s)
      note('knee past its limit (rad)', a['knee' + s], 2.3, i, s)
      note('wrist bent past its limit (rad)', Math.abs(a['wrist' + s]), 1.25, i, s)
      const upper = sub(j['elbow' + s], j['arm' + s]), ahead = [-Math.sin(f.yaw), 0, -Math.cos(f.yaw)]
      note('upper arm wrenched behind the back', -dot(upper, ahead) / len(upper), .8, i, s)
    }
    note('back bent too far (rad)', Math.abs(a.lean), .7, i)
    note('waist twisted too far (rad)', Math.abs(a.twist), .9, i)
    note('head turned past the shoulders (rad)', Math.abs(a.neck), 1.25, i)
    // Jerk: joints that snap, flip or jump.
    for (const name of ['hips', 'head', 'handL', 'handR', 'elbowL', 'elbowR', 'kneeL', 'kneeR']) {
      const step = len(sub(j[name], p.joints[name])), change = len(add(sub(j[name], p.joints[name]), sub(p.joints[name], pp.joints[name]), -1))
      note('joint jumps (m a frame)', step, name.startsWith('hand') ? .06 : .045, i, name)
      note('sudden jerk (m a frame squared)', change, name.startsWith('hand') ? .022 : .016, i, name)
    }
    for (const s of ['L', 'R']) {
      const pole = g => {
        const axis = sub(g.joints['hand' + s], g.joints['arm' + s]), e = sub(g.joints['elbow' + s], g.joints['arm' + s])
        return add(e, axis, -dot(e, axis) / dot(axis, axis))
      }
      const x = pole(f), y = pole(p)
      if (len(x) > .05 && len(y) > .05) note('elbow flips (rad a frame)', Math.acos(Math.min(1, dot(x, y) / len(x) / len(y))), .3, i, s)
    }
    // Balance: the weight should stay over the feet, or between them, while standing.
    if (!f.walking) {
      const weight = [[j.hips, .25], [mix(j.torso, j.neck, .5), .4], [j.head, .1], [mix(j.kneeL, j.kneeR, .5), .15], [mix(j.handL, j.handR, .5), .1]]
      const com = weight.reduce((s, [q, w]) => add(s, q, w), [0, 0, 0])
      const ahead = [-Math.sin(f.yaw), 0, -Math.cos(f.yaw)]
      const feet = ['L', 'R'].flatMap(s => along(j['ankle' + s], add(j['ankle' + s], ahead, .15), 3))
      const hull = []
      for (const x of feet) for (const y of feet) hull.push(...along(x, y, 6))
      note('weight outside the feet (m)', Math.min(...hull.map(q => Math.hypot(com[0] - q[0], com[2] - q[2]))), .09, i)
    }
    // Things must be taken from where they lie and put back there.
    for (const [side, key] of [['R', 'toolR'], ['L', 'toolL']]) {
      if (f[key] === p[key]) continue
      const tool = f[key] ?? p[key]
      const other = side === 'R' ? 'toolL' : 'toolR'
      const passed = f[other] === tool || p[other] === tool
      const where = passed ? f.grip[side === 'R' ? 'L' : 'R'] : { spray: targets.spray, tea: targets.tea, scissors: targets.tray, curler: f[key] ? targets.tray : f.client.head,
        broom: targets.stowedGrip, comb: /lotion|comb down/.test(beats[f.beat].name) ? targets.comb : null }[tool]
      if (where) note('grab or release away from the thing (m)', len(sub(f.grip[side], where)), tool === 'curler' && !f[key] ? .2 : .09, i, tool + (f[key] ? ' taken' : ' let go'))
    }
  }
  // The loop must close on itself.
  const seam = Math.max(...Object.keys(frames[0].joints).map(k => len(sub(frames[0].joints[k], frames[n - 1].joints[k]))))
  note('jump at the loop seam (m)', seam, .03, 0)
  return { seam: +seam.toFixed(4), faults: [...worst.values()].sort((a, b) => b.value / b.limit - a.value / a.limit) }
}
