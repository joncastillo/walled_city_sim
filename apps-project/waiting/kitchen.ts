import { chop, high, wide, type Event, type Thing } from './chop'

// The rush hour in a noodle kitchen: swipe to chop what flies out of the wok, and keep off the firecrackers. The rules are in chop.ts.
const juice: Record<Thing['kind'], string> = { fishball: '#f3ead2', carrot: '#f08a34', greens: '#7dbb4c', mushroom: '#c79a6b',
  daikon: '#f4f4ea', cracker: '#ffb03a' }

export function kitchen(box: HTMLElement, say: (words: string) => void, over: (words: string) => void) {
  const stage = document.createElement('canvas'), pen = stage.getContext('2d')!
  stage.width = wide * 2
  stage.height = high * 2
  stage.setAttribute('role', 'img')
  stage.setAttribute('aria-label', 'Food flies out of a wok. Swipe over it to chop it')
  pen.scale(2, 2)
  box.append(stage)
  let frame = 0, last = 0, now = 0, finger: { x: number, y: number } | null = null, row = 0, rowAt = -9
  let trail: { x: number, y: number, at: number }[] = [], drops: { x: number, y: number, vx: number, vy: number, at: number, colour: string }[] = []
  const at: Partial<Record<Event, number>> = {}
  const since = (event: Event) => now - (at[event] ?? -9)
  const { state, stroke, play } = chop((event, thing) => {
    at[event] = now
    if (thing && event !== 'miss') for (let i = 0; i < (event === 'bang' ? 26 : 9); i++) {
      const way = Math.random() * 6.3, far = (event === 'bang' ? 220 : 110) * (.3 + Math.random())
      drops.push({ x: thing.x, y: thing.y, vx: Math.cos(way) * far, vy: Math.sin(way) * far - 40, at: now, colour: juice[thing.kind] })
    }
    if (event === 'down') over('The kitchen is a mess! Best ' + state.best + '.')
    else say('Chopped ' + state.score + '   Best ' + state.best + '   Lives ' + state.lives)
  })

  const place = (event: PointerEvent) => {
    const { left, top, width, height } = stage.getBoundingClientRect()
    return { x: (event.clientX - left) / width * wide, y: (event.clientY - top) / height * high }
  }
  const down = (event: PointerEvent) => { finger = place(event); trail = [] }
  const move = (event: PointerEvent) => {
    if (!finger) return
    const to = place(event), count = stroke(finger.x, finger.y, to.x, to.y)
    if (count) { row = now - rowAt < .5 ? row + count : count; rowAt = now }
    finger = to
    trail.push({ ...to, at: now })
  }
  const up = () => { finger = null }

  const fill = (colour: string, x: number, y: number, w: number, h: number) => { pen.fillStyle = colour; pen.fillRect(x, y, w, h) }
  const oval = (colour: string, x: number, y: number, rx: number, ry: number, from = 0, to = 6.3) => {
    pen.fillStyle = colour
    pen.beginPath()
    pen.ellipse(x, y, rx, ry, 0, from, to)
    pen.fill()
  }
  // Around its own middle, at a size of 20.
  const looks: Record<Thing['kind'], () => void> = {
    fishball() { oval('#d9cba4', 0, 0, 19, 19); oval('#f3ead2', -2, -3, 16, 15); oval('#fffaf0', -7, -8, 5, 4) },
    carrot() {
      fill('#5d9a3a', -23, -5, 7, 10)
      pen.fillStyle = '#f08a34'
      pen.beginPath(); pen.moveTo(-17, -9); pen.lineTo(24, 0); pen.lineTo(-17, 9); pen.fill()
      for (const x of [-10, -1, 8]) fill('#c9661c', x, -4, 1.5, 7)
    },
    greens() { oval('#4f8a32', -6, -4, 13, 15); oval('#66a842', 5, -5, 13, 14); oval('#e9f0d4', 0, 11, 8, 11) },
    mushroom() { fill('#e8d9bd', -6, 0, 12, 17); oval('#8a5a36', 0, 1, 20, 17, Math.PI, Math.PI * 2); oval('#b07c4e', -6, -7, 4, 3) },
    daikon() { fill('#66a842', -25, -4, 8, 8); oval('#d9dccb', 0, 1, 20, 10); oval('#f4f4ea', 0, -1, 19, 8) },
    cracker() {
      fill('#8f1c17', -10, -17, 20, 34); fill('#d8322a', -8, -17, 14, 34); fill('#ffc94d', -10, -10, 20, 4); fill('#ffc94d', -10, 7, 20, 4)
      pen.strokeStyle = '#d8cfb8'; pen.lineWidth = 2
      pen.beginPath(); pen.moveTo(0, -17); pen.quadraticCurveTo(8, -26, 3, -31); pen.stroke()
      oval(now * 20 % 2 < 1 ? '#fff3b0' : '#ff8a2a', 3, -32, 5, 5)
    },
  }
  function thing(one: Thing) {
    if (one.cut !== undefined && one.kind === 'cracker') return
    const halves = one.cut === undefined ? [0] : [-1, 1]
    for (const side of halves) {
      pen.save()
      pen.translate(one.x, one.y)
      if (side) {
        // Each half keeps to its side of the knife's way.
        pen.globalAlpha = Math.max(0, 1 - one.since * 1.3)
        pen.rotate(one.cut!)
        pen.translate(0, side * (3 + one.since * 60))
        pen.rotate(side * one.since * 2)
        pen.beginPath()
        pen.rect(-40, side < 0 ? -40 : 0, 80, 40)
        pen.clip()
        pen.rotate(-one.cut!)
      }
      pen.rotate(one.turn)
      pen.scale(one.size / 20, one.size / 20)
      looks[one.kind]()
      pen.restore()
    }
  }
  function draw() {
    pen.save()
    if (since('bang') < .35) pen.translate(Math.sin(now * 95) * 5, Math.cos(now * 80) * 4)
    fill('#1b2a27', -6, -6, wide + 12, high + 12)
    for (let y = 0; y < 7; y++) for (let x = 0; x < 9; x++) fill((x * 5 + y * 3) % 7 ? '#22342f' : '#263b35', x * 34 - 2, y * 30 - 4, 32, 28)
    fill('#3b2a1c', -6, 24, wide + 12, 5)
    for (const [i, colour] of ['#8a2f22', '#c8a03c', '#3f5d7a', '#8a2f22', '#58724a'].entries()) fill(colour, 22 + i * 58, 8, 13, 16)
    for (const one of state.things) thing(one)
    // The wok it all comes from and goes back to.
    oval('#ff8a2a55', wide / 2, high + 4, 120 + Math.sin(now * 13) * 5, 20)
    oval('#0c0f10', wide / 2, high + 10, 150, 22)
    drops = drops.filter(one => now - one.at < .6)
    for (const one of drops) {
      const age = now - one.at
      pen.globalAlpha = 1 - age / .6
      oval(one.colour, one.x + one.vx * age, one.y + one.vy * age + 200 * age * age, 3, 3)
    }
    pen.globalAlpha = 1
    trail = trail.filter(one => now - one.at < .13)
    pen.lineCap = 'round'
    pen.strokeStyle = '#eef6ff'
    for (let i = 1; i < trail.length; i++) {
      pen.lineWidth = 1 + 5 * i / trail.length
      pen.beginPath(); pen.moveTo(trail[i - 1].x, trail[i - 1].y); pen.lineTo(trail[i].x, trail[i].y); pen.stroke()
    }
    if (since('bang') < .12) fill('#fff3b0cc', -6, -6, wide + 12, high + 12)
    else if (since('miss') < .2) fill('#c8322b44', -6, -6, wide + 12, high + 12)
    const cracker = state.things.some(one => one.kind === 'cracker' && one.cut === undefined)
    const words = now - rowAt < .7 && row > 1 ? row + ' IN A ROW!' : cracker && state.score < 20 ? 'NOT THE FIRECRACKER!' : state.score < 3 ? 'SWIPE TO CHOP!' : ''
    pen.textAlign = 'center'
    pen.font = 'bold 20px system-ui, sans-serif'
    pen.fillStyle = cracker && !(row > 1 && now - rowAt < .7) ? '#ff6a4d' : '#ffdf9c'
    if (words) pen.fillText(words, wide / 2, 52)
    pen.restore()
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
  addEventListener('pointercancel', up)
  say('Dinner rush! Swipe to chop, but not the firecrackers.')
  frame = requestAnimationFrame(time => { last = time; step(time) })
  return () => {
    cancelAnimationFrame(frame)
    removeEventListener('pointerdown', down)
    removeEventListener('pointermove', move)
    removeEventListener('pointerup', up)
    removeEventListener('pointercancel', up)
  }
}
