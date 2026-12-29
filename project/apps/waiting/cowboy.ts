import type { WaitingGame } from './index'
import { night } from './night'
import { barrel, duel, middle, type Event } from './duel'

// Quick draw. A cowboy who fell through time stands in an alley. Swipe to jump over the barrels, tap to fire at the outlaws.
// It gets faster with every point (duel.ts).
const wide = 300, high = 190, ground = 160, swipe = 14

export const cowboy: WaitingGame = (box, say, over, onInput) => {
  const stage = document.createElement('canvas'), pen = stage.getContext('2d')!
  stage.width = wide * 2
  stage.height = high * 2
  stage.setAttribute('role', 'img')
  stage.setAttribute('aria-label', 'A cowboy who jumps over barrels and fires')
  pen.scale(2, 2)
  box.append(stage)
  let frame = 0, last = 0, now = 0, from: { x: number, y: number } | null = null
  const at: Partial<Record<Event, number>> = {}, done = { over: 0, shot: 0 }
  const since = (event: Event) => now - (at[event] ?? -9)
  const { state, jump, fire, play } = duel(event => {
    at[event] = now
    if (event === 'over' || event === 'shot') done[event]++
    if (event === 'shot' && done.shot % 4 === 0) state.lives = Math.min(3, state.lives + 1)
    if (event === 'down') over('Lights out in the alley! Best ' + state.best + '.')
    else if (event !== 'jump') say('Score ' + state.score + '   Best ' + state.best + '   Lives ' + state.lives)
  })

  const down = (event: PointerEvent) => {
    onInput?.()
    from = { x: event.clientX, y: event.clientY }
  }
  // A swipe counts as soon as it is long enough, and a touch that ends without one is a shot.
  const move = (event: PointerEvent) => {
    if (!from || Math.hypot(event.clientX - from.x, event.clientY - from.y) < swipe) return
    jump()
    from = null
  }
  const up = () => {
    if (from) fire()
    from = null
  }
  const cancel = () => { from = null }
  const key = (event: KeyboardEvent) => {
    if (!/^(Arrow(Up|Left|Right)| )$/.test(event.key)) return
    event.preventDefault()
    onInput?.()
    if (event.key === ' ') fire()
    else if (!event.repeat) jump()
  }

  const fill = (colour: string, x: number, y: number, w: number, h: number) => { pen.fillStyle = colour; pen.fillRect(x, y, w, h) }
  const disc = (colour: string, x: number, y: number, r: number) => {
    pen.fillStyle = colour
    pen.beginPath()
    pen.arc(x, y, Math.max(0, r), 0, 7)
    pen.fill()
  }
  // 'aim' is 0 with the arm down and 1 with it out. 'tuck' pulls his knees up.
  function man(x: number, y: number, coat: string, hat: string, facing: number, lean: number, aim: number, tuck = 0) {
    pen.save()
    pen.translate(x, y)
    pen.rotate(lean)
    pen.scale(facing, 1)
    fill('#26343f', -7 - tuck * 3, -24, 6, 24 - tuck * 10)
    fill('#2c3d4a', 1 + tuck * 5, -24 - tuck * 3, 6, 24 - tuck * 11)
    fill(coat, -9, -48, 18, 27)
    fill('#c8322b', -6, -50, 12, 4)
    fill('#c99a6b', -5, -60, 11, 11)
    fill(hat, -13, -62 - tuck * 4, 27, 3)
    fill(hat, -6, -69 - tuck * 4, 13, 8)
    pen.translate(5, -43)
    pen.rotate((1 - aim) * 1.25)
    fill(coat, 0, -3, 17, 6)
    fill('#9aa0a4', 17, -4, 11, 3)
    pen.restore()
  }
  function draw() {
    pen.save()
    if (since('hit') < .2 || since('down') < .3) pen.translate(Math.sin(now * 90) * 4, 0)
    night(pen, ground, now)
    fill('#182739', -5, ground, wide + 10, high - ground)
    for (let i = 0; i < 26; i++) fill(i%2 ? '#bd567e' : '#368694', (i*73)%300, ground+3+i%22, i%20, 1)
    for (const one of state.outlaws) {
      const fall = one.shot === undefined ? 0 : (one.age - one.shot) / .35
      pen.globalAlpha = Math.min(1, one.age * 9) * (1 - fall)
      if (!fall) {
        fill('#111324', middle + one.side * 115 - 13, ground - 79, 26, 5)
        fill('#ff6674', middle + one.side * 115 - 13, ground - 79, 26 * Math.max(0, 1 - one.age / one.time), 5)
      }
      man(middle + one.side * 115, ground, '#4b3b63', '#17131f', -one.side, -one.side * -fall * 1.4, Math.min(1, one.age / one.time))
      pen.globalAlpha = 1
    }
    for (const one of state.barrels) {
      pen.save()
      pen.translate(one.x, ground - barrel)
      for (let i = 1; i < 4; i++) fill('#b9a98a' + (50 - i * 12), -one.way * (barrel + i * 9), i * 4 - 9, 8, 2)
      pen.rotate(one.x / barrel)
      disc('#7a4a24', 0, 0, barrel)
      disc('#935c30', 0, 0, barrel - 4)
      fill('#b9b2a4', -barrel, -2, barrel * 2, 4)
      pen.restore()
    }
    const aim = Math.max(0, 1 - since('shot') / .25), { height, facing } = state
    fill('#0006', middle - 13 + height / 8, ground + 1, 26 - height / 4, 3)
    man(middle, ground - height, '#8a5a2b', '#5d3a1a', facing, height / 50 * .12 * facing, aim, Math.min(1, height / 25))
    if (aim > .5) {
      disc('#ffe9a8', middle + facing * 36, ground - height - 42, aim * 9)
      fill('#ffe9a8', facing > 0 ? middle + 38 : 40, ground - 44, 72, 1.5)
    }
    if (since('hit') < .25) fill('#c8322b55', -5, 0, wide + 10, high)
    pen.restore()
    // Says what to do until each has been done twice.
    const barrels = state.barrels.some(one => !one.over), drawn = state.outlaws.some(one => one.shot === undefined)
    const words = barrels && done.over < 2 ? 'SWIPE TO JUMP!' : drawn && done.shot < 2 ? 'TAP TO FIRE!' : ''
    pen.textAlign = 'center'
    pen.font = 'bold 20px system-ui, sans-serif'
    pen.fillStyle = barrels ? '#ffdf9c' : '#ff6a4d'
    if (words) pen.fillText(words, wide / 2, 28)
  }
  function step(time: number) {
    frame = requestAnimationFrame(step)
    const passed = Math.max(0, time - last) / 1000
    last = time
    now += Math.min(.1, passed)
    play(passed)
    draw()
  }
  addEventListener('pointerdown', down)
  addEventListener('pointermove', move)
  addEventListener('pointerup', up)
  addEventListener('pointercancel', cancel)
  addEventListener('keydown', key)
  say('Swipe to jump. Tap to fire. Four hits restore a life.')
  frame = requestAnimationFrame(time => { last = time; step(time) })
  return () => {
    cancelAnimationFrame(frame)
    removeEventListener('pointerdown', down)
    removeEventListener('pointermove', move)
    removeEventListener('pointerup', up)
    removeEventListener('pointercancel', cancel)
    removeEventListener('keydown', key)
  }
}
