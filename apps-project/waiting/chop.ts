// The rules of the kitchen game (kitchen.ts), without a screen, so that a test can play them (tools-project/chop.test.mjs).
// Food is thrown up over the wok. A stroke through it chops it. Food that falls back whole costs a life, and so does
// a stroke through a firecracker. Nothing counts before the first chop, as the player may still be looking around. It gets faster with every point.
export const wide = 300, high = 230
export const foods = ['fishball', 'carrot', 'greens', 'mushroom', 'daikon'] as const
export type Kind = typeof foods[number] | 'cracker'
export type Thing = { kind: Kind, x: number, y: number, vx: number, vy: number, turn: number, spin: number, size: number,
  // The way the knife went, and how long ago in seconds.
  cut?: number, since: number }
export type Event = 'chop' | 'miss' | 'bang' | 'down'

const pull = 520, lives = 3

export function chop(tell: (event: Event, thing?: Thing) => void, random: () => number = Math.random) {
  const state = { score: 0, best: 0, lives, things: [] as Thing[] }
  let next = .4, ended = false
  const speed = () => 1 + Math.min(.9, state.score * .014)
  function toss() {
    // No cracker among the first few, while the player finds out what to do.
    const cracker = state.score > 3 && random() < .16 + Math.min(.12, state.score * .002)
    const x = 40 + random() * (wide - 80), rise = high * (.66 + random() * .27)
    state.things.push({ kind: cracker ? 'cracker' : foods[Math.floor(random() * foods.length)], x, y: high + 20,
      vx: (wide / 2 - x) * (.2 + random() * .5), vy: -Math.sqrt(2 * pull * rise), turn: random() * 6, spin: (random() - .5) * 9,
      size: 17 + random() * 5, since: 0 })
  }
  function lose(event: 'miss' | 'bang', thing: Thing) {
    state.lives--
    tell(event, thing)
    if (state.lives > 0) return
    ended = true
    tell('down')
  }
  // The finger went from one point to another. Tells how many things it chopped.
  function stroke(x0: number, y0: number, x1: number, y1: number) {
    const dx = x1 - x0, dy = y1 - y0, long = dx * dx + dy * dy
    let count = 0
    if (long < 4) return count
    for (const thing of state.things) {
      if (ended || thing.cut !== undefined) continue
      const along = Math.max(0, Math.min(1, ((thing.x - x0) * dx + (thing.y - y0) * dy) / long))
      // A finger is not a thin blade.
      if (Math.hypot(thing.x - x0 - dx * along, thing.y - y0 - dy * along) > thing.size + 6) continue
      thing.cut = Math.atan2(dy, dx)
      if (thing.kind === 'cracker') { lose('bang', thing); continue }
      count++
      state.score++
      state.best = Math.max(state.best, state.score)
      tell('chop', thing)
    }
    return count
  }
  function play(passed: number) {
    if (ended) return
    const time = Math.min(.1, passed) * speed()
    next -= time
    if (next <= 0) {
      toss()
      if (state.score > 3 && random() < .45) toss()
      if (state.score > 15 && random() < .4) toss()
      next = .42 + random() * .22
    }
    for (const thing of [...state.things]) {
      if (thing.cut !== undefined) thing.since += time
      thing.vy += pull * time
      thing.x += thing.vx * time
      thing.y += thing.vy * time
      thing.turn += thing.spin * time
      if (thing.y < high + 30 || thing.vy < 0) continue
      state.things.splice(state.things.indexOf(thing), 1)
      if (!ended && state.score && thing.cut === undefined && thing.kind !== 'cracker') lose('miss', thing)
    }
  }
  return { state, stroke, play }
}
