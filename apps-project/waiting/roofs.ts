// The rules of the postman's game (postman.ts), without a screen, so that a test can play them (tools-project/roofs.test.mjs).
// The walled city's post went over the roofs. He runs by himself: leap the gaps and the water tanks, duck the aerials, stay
// down while a jet comes in to Kai Tak, and drop letters in the red boxes. It gets faster with every point.
export type Kind = 'tank' | 'aerial' | 'jet' | 'box'
export type Thing = { kind: Kind, x: number, wide: number, done?: boolean, posted?: boolean }
export type Roof = { x: number, end: number, top: number }
export type Event = 'leap' | 'duck' | 'post' | 'over' | 'hit' | 'fall' | 'down'

export const tank = 15, reach = 75
const pull = 1000, kick = 320, crouch = .55, rest = 1.1

export function roofs(tell: (event: Event) => void, random: () => number = Math.random) {
  // 'at' is how far he has run, and 'feet' how high he is. 'low' is the time he still stays down.
  const state = { score: 0, best: 0, lives: 3, at: 0, feet: 0, rising: 0, low: 0, held: false, safe: 0, begun: false,
    roofs: [{ x: -200, end: Infinity, top: 0 }] as Roof[], things: [] as Thing[] }
  const landed = new Set<Roof>()
  let next = 0, turn = 0, ended = false, last = ''
  const speed = () => 140 + Math.min(130, state.score * 3.2)
  const under = (x: number) => state.roofs.find(roof => x >= roof.x && x <= roof.end)
  const standing = () => { const roof = under(state.at); return !!roof && state.feet <= roof.top }

  // One more thing to get past. The first ones come in turn, so that each move is learned alone.
  function add() {
    const all = ['gap', 'aerial', 'box', 'tank', 'jet', 'gap']
    let kind = all[turn++], wide = 0
    if (turn > 5) do kind = all[Math.floor(random() * all.length)]; while (kind === last && kind !== 'gap')
    last = kind
    if (kind === 'gap') {
      const roof = state.roofs[state.roofs.length - 1]
      wide = speed() * (.26 + random() * .1)
      roof.end = next
      state.roofs.push({ x: next + wide, end: Infinity, top: Math.max(-16, Math.min(16, roof.top + (random() - .5) * 24)) })
    } else {
      wide = kind === 'jet' ? speed() * .75 : kind === 'tank' ? 16 : 10
      state.things.push({ kind: kind as Kind, x: next, wide })
    }
    next += wide + speed() * (Math.max(.68, .95 - state.score * .008) + random() * .3)
  }
  function begin() {
    if (state.begun) return
    state.begun = true
    next = state.at + speed() * 1.3
  }
  function point(by: number, event: Event) {
    state.score += by
    state.best = Math.max(state.best, state.score)
    tell(event)
  }
  function lose(event: 'hit' | 'fall') {
    state.lives--
    state.safe = rest
    tell(event)
    if (state.lives > 0) return
    ended = true
    tell('down')
  }
  function leap() {
    if (ended) return
    begin()
    if (!standing()) return
    state.rising = kick
    state.low = 0
    state.held = false
    tell('leap')
  }
  // Down for a moment, or for as long as the finger stays.
  function duck(held = false) {
    if (ended) return
    begin()
    // In the air he comes down at once.
    if (!standing()) state.rising = Math.min(state.rising, -kick)
    if (state.low <= 0) tell('duck')
    state.low = crouch
    state.held = held
  }
  const rise = () => { state.held = false }
  function post() {
    if (ended) return
    begin()
    const box = state.things.find(one => one.kind === 'box' && !one.posted && one.x > state.at - 20 && one.x < state.at + reach)
    if (!box) return
    box.posted = true
    point(2, 'post')
  }
  function play(passed: number) {
    if (ended) return
    const time = Math.min(.05, passed), before = state.feet
    state.safe = Math.max(0, state.safe - time)
    state.low = state.held ? crouch / 2 : Math.max(0, state.low - time)
    state.at += speed() * time
    state.rising -= pull * time
    state.feet += state.rising * time
    while (state.begun && next < state.at + 420) add()
    const now = under(state.at)
    // The edge of a roof a little higher still carries him. Farther down there is only the wall.
    if (now && state.feet <= now.top && before > now.top - 12) {
      state.feet = now.top
      state.rising = Math.max(0, state.rising)
      if (now.x > 0 && !landed.has(now)) { landed.add(now); point(1, 'over') }
    } else if (state.feet < -60) {
      // Someone's washing line catches him, and he climbs out on the next roof.
      const ahead = state.roofs.find(one => one.x > state.at) ?? now!
      state.at = Math.max(state.at, ahead.x + 4)
      state.feet = ahead.top
      state.rising = 0
      landed.add(ahead)
      lose('fall')
    }
    for (const one of state.things) {
      if (one.done || state.at + 5 < one.x) continue
      const top = under(one.x)?.top ?? 0
      if (state.at - 5 > one.x + one.wide) {
        one.done = true
        if (one.kind !== 'box' && !ended) point(one.kind === 'jet' ? 2 : 1, 'over')
        continue
      }
      const bad = one.kind === 'tank' ? state.feet < top + tank - 3 : one.kind === 'box' ? false : state.low <= 0
      if (!bad || state.safe > 0 || ended || state.feet < top - 12) continue
      one.done = true
      lose('hit')
    }
    state.things = state.things.filter(one => one.x + one.wide > state.at - 120)
    state.roofs = state.roofs.filter(one => one.end > state.at - 120)
  }
  return { state, leap, duck, rise, post, play, speed }
}
