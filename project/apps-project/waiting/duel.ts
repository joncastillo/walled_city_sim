// The rules of the cowboy game, without the drawing. Lengths are in points of the picture, not metres.
// Barrels roll through where he stands and he has to be in the air as they pass. Outlaws draw, and he has to be quicker.
export const middle = 150, edge = 175, barrel = 13
const lives = 3, airtime = .44, leap = 50, reach = 15, together = .55
export type Barrel = { x: number, way: 1 | -1, speed: number, over?: true }
export type Outlaw = { side: 1 | -1, age: number, time: number, shot?: number }
export type Event = 'jump' | 'over' | 'shot' | 'hit' | 'down'

export function duel(happened: (event: Event) => void, random = Math.random) {
  const barrels: Barrel[] = [], outlaws: Outlaw[] = []
  let clock = 0, next = .4, air = 0, safe = 0, landing = 0
  const state = { score: 0, best: 0, lives, height: 0, facing: 1 as 1 | -1, barrels, outlaws }
  // From 0 to 1 over the first 25 points.
  const hard = () => Math.min(1, state.score / 25)

  function point(event: Event) {
    state.best = Math.max(state.best, ++state.score)
    happened(event)
  }
  function hurt() {
    if (safe > 0) return
    safe = .7
    if (--state.lives) return happened('hit')
    happened('down')
    barrels.length = outlaws.length = 0
    state.score = 0
    state.lives = lives
    next = clock + 1
  }
  function send() {
    const side = random() < .5 ? 1 : -1, drawn = outlaws.some(one => !one.shot)
    if (!drawn && random() < .42) outlaws.push({ side, age: 0, time: 1.15 - .55 * hard() })
    else {
      const speed = 250 + 230 * hard(), arrives = clock + edge / speed
      // Two barrels never need two jumps at once.
      if (arrives - landing < together) return
      landing = arrives
      barrels.push({ x: middle + side * edge, way: -side as 1 | -1, speed })
    }
    next = clock + (.62 - .3 * hard()) * (.8 + random() * .4)
  }
  function step(time: number) {
    clock += time
    safe -= time
    air = Math.max(0, air - time)
    const part = air / airtime
    state.height = leap * 4 * part * (1 - part)
    if (clock >= next) send()
    for (const one of [...barrels]) {
      one.x += one.way * one.speed * time
      if (!one.over && Math.abs(one.x - middle) < reach && state.height < barrel) {
        barrels.splice(barrels.indexOf(one), 1)
        hurt()
      } else if (!one.over && (one.x - middle) * one.way > reach) {
        one.over = true
        point('over')
      }
      if ((one.x - middle) * one.way > edge) barrels.splice(barrels.indexOf(one), 1)
    }
    for (const one of [...outlaws]) {
      one.age += time
      if (one.shot !== undefined ? one.age - one.shot > .35 : one.age > one.time) {
        outlaws.splice(outlaws.indexOf(one), 1)
        if (one.shot === undefined) hurt()
      }
    }
  }
  return {
    state,
    jump() {
      // A swipe just before he lands still counts.
      if (air > .08) return
      air = airtime
      happened('jump')
    },
    fire() {
      const one = outlaws.find(one => one.shot === undefined)
      if (!one) return
      one.shot = one.age
      state.facing = one.side
      point('shot')
    },
    // In small steps, so that a slow page plays at the same speed. A long stop of the page counts as a short one and
    // costs no life.
    play(time: number) {
      for (let left = Math.min(.1, time); left > 0; left -= 1 / 60) step(Math.min(left, 1 / 60))
    },
  }
}
