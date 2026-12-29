// A take can have eight keys, each 18 to 58 frames long. Only the numeric
// route travels to the CPU worker. Cues and the casting stay here.
import assert from 'node:assert/strict'

const { sin, cos, atan2, hypot, ceil, abs, min, max } = Math
const round = n => +n.toFixed(6)
export const wrap = h => atan2(sin(h), cos(h))
export const heading = (a, b) => atan2(b[0] - a[0], b[1] - a[1])
export const distance = (a, b) => hypot(b[0] - a[0], b[1] - a[1])
export const point = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
const pose = (p, h) => [p[0], p[1], wrap(h)].map(round)

export function walk(path, pace, options = {}) {
  assert.ok(path.length > 1 && pace >= .28 && pace <= .94)
  const { start = heading(...path), end = heading(...path.slice(-2)), ready, arrive, look = 0, lean = .055 } = options
  const route = { from: pose(path[0], start), keys: [] }
  if (ready) route.body = ready
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i]
    const length = distance(a, b)
    const parts = ceil(length / (pace * 1.43))
    assert.ok(length > .08)
    for (let j = 1; j <= parts; j++) {
      const last = j === parts && i === path.length - 1
      const toward = heading(a, b)
      const bend = last ? end : j === parts ? toward + .5 * wrap(heading(b, path[i + 1]) - toward) : toward
      const h = wrap(bend)
      const previous = (route.keys.at(-1)?.at ?? route.from)[2]
      const turn = wrap(h - previous)
      const settle = (last ? .18 : 0) + (!route.keys.length ? .14 : 0)
      const seconds = max(.72, min(1.9, length / parts / pace + .3 * abs(turn) + settle))
      const at = point(a, b, j / parts)
      const key = { at: pose(at, h), seconds: round(seconds) }
      if (last) {
        if (arrive) key.body = arrive
      } else {
        // Match salon_walk. The last of four target frames leads the centre by 1.5 frames.
        const speed = round(pace * max(.62, cos(turn * .64)))
        key.speed = speed
        key.at = pose([at[0] + sin(h) * speed / 20, at[1] + cos(h) * speed / 20], h)
        key.body = { lean, head: .035, turn: round(max(-.28, min(.28, .23 * turn + look))) }
      }
      route.keys.push(key)
    }
  }
  assert.ok(route.keys.length <= 8, 'Split the walk at a natural pause')
  return route
}

export function plan() {
  const routes = {}, beats = []
  const add = (actor, action, cue, spec, space = 'local') => {
    const name = actor + '-' + action
    assert.match(name, /^[a-z][a-z0-9-]{1,59}$/)
    assert.ok(!(name in routes), name)
    routes[name] = spec
    beats.push({ actor, action, cue, space, name })
  }
  return { add, routes, beats }
}
