import type { WaitingGame } from './index'
import { night } from './night'
import { reach, roofs, tank, type Event, type Roof } from './roofs'

// The night post of the walled city, over its roofs. Swipe up to leap, down to duck, tap to post a letter. The rules are in roofs.ts.
const wide = 300, high = 210, base = 142, his = 78, swipe = 14
const walls = ['#3c3a33', '#443329', '#2f3b3a', '#40382b'], lamps = ['#ffc56e', '#ffdf9c', '#9fd8c4', '#ffae5c']

export const postman: WaitingGame = (box, say, over, onInput) => {
  const stage = document.createElement('canvas'), pen = stage.getContext('2d')!
  stage.width = wide * 2
  stage.height = high * 2
  stage.setAttribute('role', 'img')
  stage.setAttribute('aria-label', 'A postman who runs over the roofs of the walled city')
  pen.scale(2, 2)
  box.append(stage)
  let frame = 0, last = 0, now = 0, from: { x: number, y: number } | null = null, letter = 0
  const at: Partial<Record<Event, number>> = {}, done = { leap: 0, duck: 0, post: 0 }
  const since = (event: Event) => now - (at[event] ?? -9)
  const { state, leap, duck, rise, post, play } = roofs(event => {
    at[event] = now
    if (event === 'leap' || event === 'duck' || event === 'post') done[event]++
    if (event === 'post') letter = state.things.find(one => one.posted && one.x > state.at - 25)?.x ?? state.at
    if (event === 'post' && done.post % 2 === 0) state.lives = Math.min(3, state.lives + 1)
    if (event === 'down') over('No post today! Best ' + state.best + '.')
    else if (event !== 'leap' && event !== 'duck') say('Score ' + state.score + '   Best ' + state.best + '   Lives ' + state.lives)
  })

  const down = (event: PointerEvent) => {
    onInput?.()
    from = { x: event.clientX, y: event.clientY }
  }
  // A swipe counts as soon as it is long enough, and a touch that ends without one is a letter.
  const move = (event: PointerEvent) => {
    if (!from || Math.hypot(event.clientX - from.x, event.clientY - from.y) < swipe) return
    if (event.clientY - from.y > Math.abs(event.clientX - from.x) * .7) duck(true)
    else leap()
    from = null
  }
  const up = () => {
    if (from) post()
    from = null
    rise()
  }
  const cancel = () => { from = null; rise() }
  const key = (event: KeyboardEvent) => {
    if (!/^(ArrowUp|ArrowDown| )$/.test(event.key)) return
    event.preventDefault()
    onInput?.()
    if (event.repeat) return
    if (event.key === 'ArrowUp') leap()
    else if (event.key === 'ArrowDown') duck(true)
    else post()
  }
  const keyUp = (event: KeyboardEvent) => { if (event.key === 'ArrowDown') rise() }

  const fill = (colour: string, x: number, y: number, w: number, h: number) => { pen.fillStyle = colour; pen.fillRect(x, y, w, h) }
  const line = (colour: string, thick: number, ...points: number[]) => {
    pen.strokeStyle = colour
    pen.lineWidth = thick
    pen.beginPath()
    for (let i = 0; i < points.length; i += 2) pen.lineTo(points[i], points[i + 1])
    pen.stroke()
  }
  function aerial(x: number, y: number, tall: number, colour: string) {
    line(colour, 1.5, x, y, x, y - tall)
    for (let i = 0; i < 4; i++) line(colour, 1, x - 9 + i, y - tall + i * 4, x + 9 - i, y - tall + i * 4)
  }
  function block(roof: Roof) {
    const x = roof.x - state.at + his, w = Math.min(wide + 40, roof.end - state.at + his) - x, y = base - roof.top
    const own = Math.abs(Math.round(roof.x * 7))
    fill(walls[own % 4], x, y, w, high)
    // Homes keep their places on the wall while it goes by, so only those in the picture are drawn.
    for (let i = Math.max(0, Math.floor((-x - 20) / 24)); i * 24 < Math.min(w, wide - x + 20) - 18; i++) for (let k = 0; k < 3; k++) {
      const kind = (i * 7 + k * 5 + own) % 6
      fill(kind < 4 ? lamps[kind] + 'cc' : '#15191a', x + 8 + i * 24, y + 13 + k * 21, 10, 11)
      line('#0007', 1, x + 6 + i * 24, y + 18 + k * 21, x + 20 + i * 24, y + 18 + k * 21)
    }
    fill('#77705f', x - 2, y, w + 4, 4)
    fill('#0005', x, y + 4, w, 3)
  }
  function jet(x: number) {
    pen.save()
    pen.translate(x, 60)
    pen.fillStyle = '#fff6d022'
    pen.beginPath(); pen.moveTo(-58, 8); pen.lineTo(-160, 90); pen.lineTo(-80, 90); pen.fill()
    pen.fillStyle = '#c9d0d4'
    pen.beginPath(); pen.ellipse(0, 0, 68, 13, 0, 0, 7); pen.fill()
    pen.beginPath(); pen.moveTo(38, -6); pen.lineTo(72, -34); pen.lineTo(80, -34); pen.lineTo(66, 0); pen.fill()
    fill('#c8322b', -60, 1, 124, 3)
    pen.fillStyle = '#8b9499'
    pen.beginPath(); pen.moveTo(-14, 4); pen.lineTo(30, 26); pen.lineTo(42, 24); pen.lineTo(16, 3); pen.fill()
    fill('#5c656a', -2, 13, 20, 8)
    for (let i = 0; i < 13; i++) fill('#26343f', -44 + i * 7, -5, 3, 3)
    for (const leg of [-40, 6]) { line('#5c656a', 2, leg, 10, leg, 24); fill('#15191a', leg - 4, 22, 8, 5) }
    fill(now * 6 % 2 < 1 ? '#ff4a3a' : '#7a1c16', -2, -15, 4, 3)
    pen.restore()
  }
  function man() {
    const flat = state.low > 0, top = base - state.feet, air = state.rising !== 0, stride = Math.sin(state.at * .16)
    if (state.safe > 0 && now * 12 % 2 < 1) return
    pen.save()
    pen.translate(his, top)
    if (flat) {
      fill('#f3ebd7', -15, -9, 24, 8)
      fill('#26343f', -24, -6, 11, 5)
      fill('#8a5a2b', -10, -13, 13, 6)
      fill('#c99a6b', 9, -11, 8, 8)
      fill('#25406a', 8, -14, 12, 4)
    } else {
      pen.rotate(air ? -.12 : .1)
      const spread = air ? 1 : stride
      line('#26343f', 4.5, 0, -15, spread * 9, air ? -5 : -Math.max(0, stride) * 3)
      line('#2c3d4a', 4.5, 0, -15, -spread * 9, air ? -3 : -Math.max(0, -stride) * 3)
      fill('#f3ebd7', -6, -32, 12, 18)
      line('#c99a6b', 3, 2, -28, 10 + stride * 3, since('post') < .2 ? -34 : -22)
      fill('#8a5a2b', -13, -26, 10, 11)
      line('#5d3a1a', 1.5, -8, -26, 4, -32)
      fill('#c99a6b', -3, -41, 9, 9)
      fill('#25406a', -4, -44, 13, 4)
    }
    pen.restore()
  }
  function draw() {
    const roar = state.things.find(one => one.kind === 'jet' && !one.done && one.x - state.at < 230)
    pen.save()
    if (since('hit') < .25 || since('fall') < .25) pen.translate(Math.sin(now * 90) * 4, 0)
    else if (roar) pen.translate(0, Math.sin(now * 70) * 1.2)
    night(pen, 94, now)
    fill('#2a2a33', -6, 74, wide + 12, high)
    // The rest of the city, which is farther off and goes by slowly.
    for (let i = Math.floor(state.at * .25 / 38); i < state.at * .25 / 38 + 10; i++) {
      const x = i * 38 - state.at * .25 - 20, y = 66 + (i * 29) % 34
      fill('#1a2027', x, y, 36, high)
      for (let k = 0; k < 6; k++) if ((i * 5 + k * 3) % 4) fill('#ffc56e44', x + 5 + (k % 3) * 10, y + 9 + (k >> 1) * 12, 4, 6)
      aerial(x + 9 + (i * 11) % 18, y, 13, '#1a2027')
    }
    for (const roof of state.roofs) block(roof)
    for (const one of state.things) {
      const x = one.x - state.at + his, y = base - (state.roofs.find(roof => one.x >= roof.x && one.x <= roof.end)?.top ?? 0)
      if (one.kind === 'tank') {
        fill('#5b7f93', x, y - tank, one.wide, tank)
        fill('#88adbf', x + 2, y - tank, 3, tank)
        fill('#3d5968', x - 1, y - tank - 2, one.wide + 2, 3)
      } else if (one.kind === 'box') {
        fill('#5d5a50', x + 4, y - 12, 3, 12)
        fill('#c8322b', x - 2, y - 28, 15, 17)
        fill('#7a1c16', x + 1, y - 24, 9, 2)
        if (one.posted) fill('#f3ead2', x + 2, y - 27, 7, 4)
      } else if (one.kind === 'aerial') {
        // It leans over the way at the height of his head.
        line('#a9a08c', 2, x + 24, y, x + 24, y - 46, x - 10, y - 38)
        for (let i = 0; i < 5; i++) line('#d8cfb8', 1.5, x - 8 + i * 7, y - 46 + i, x - 8 + i * 7, y - 24 - i)
      }
    }
    man()
    if (since('post') < .8) {
      pen.fillStyle = '#94ffe3'
      pen.font = 'bold 13px monospace'
      pen.fillText(done.post % 2 ? 'POSTED!' : 'TEA BREAK!', his, base - state.feet - 54)
    }
    const flown = since('post') / .3
    if (flown < 1) {
      const to = letter - state.at + his + 5, x = his + (to - his) * flown
      fill('#f3ead2', x, base - state.feet - 30 - Math.sin(flown * 3.1) * 14, 9, 6)
    }
    for (const one of state.things) if (one.kind === 'jet') jet(his + (one.x + one.wide / 2 - state.at) * 1.9)
    if (since('hit') < .2 || since('fall') < .2) fill('#c8322b44', -6, -6, wide + 12, high + 12)
    pen.restore()
    // Says what to do until each has been done twice.
    const near = state.things.find(one => !one.done && !one.posted && one.x > state.at - 10 && one.x < state.at + 190)
    const words = !state.begun ? 'SWIPE UP TO LEAP!' : near?.kind === 'jet' ? 'JET! SWIPE DOWN AND HOLD!'
      : near?.kind === 'aerial' && done.duck < 3 ? 'SWIPE DOWN TO DUCK!' : near?.kind === 'box' && done.post < 2 ? 'TAP TO POST!'
        : !near && done.leap < 3 ? 'SWIPE UP TO LEAP!' : ''
    pen.textAlign = 'center'
    pen.font = 'bold 18px system-ui, sans-serif'
    pen.fillStyle = near?.kind === 'jet' ? '#ff6a4d' : '#ffdf9c'
    if (words) pen.fillText(words, wide / 2, 24)
    if (near?.kind === 'box' && near.x < state.at + reach && !near.posted) fill('#ffdf9c', near.x - state.at + his + 2, base - 48, 7, 3)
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
  addEventListener('keyup', keyUp)
  say('Swipe up or down. Tap to post. Two letters restore a life.')
  frame = requestAnimationFrame(time => { last = time; step(time) })
  return () => {
    cancelAnimationFrame(frame)
    removeEventListener('pointerdown', down)
    removeEventListener('pointermove', move)
    removeEventListener('pointerup', up)
    removeEventListener('pointercancel', cancel)
    removeEventListener('keydown', key)
    removeEventListener('keyup', keyUp)
  }
}
