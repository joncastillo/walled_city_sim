// Quick draw. A cowboy who fell through time stands in an alley, and trouble comes from one side or from the front. Swipe away
// from a barrel, or tap to fire at an outlaw, before the time runs out. Each one that goes well leaves less time.
const wide = 300, high = 190, ground = 160, swipe = 28, lives = 3
type Move = 'left' | 'right' | 'fire'
const calls: Record<Move, string> = { left: '\u2190 SWIPE LEFT', right: 'SWIPE RIGHT \u2192', fire: 'TAP TO FIRE!' }
const moves: Move[] = ['left', 'right', 'fire']
const allowed = (score: number) => Math.max(.75, 2 - score * .07)

export function cowboy(box: HTMLElement, say: (words: string) => void) {
  const stage = document.createElement('canvas'), pen = stage.getContext('2d')!
  stage.width = wide * 2
  stage.height = high * 2
  stage.setAttribute('role', 'img')
  stage.setAttribute('aria-label', 'A cowboy who ducks and fires')
  pen.scale(2, 2)
  box.append(stage)
  let call: Move = 'fire', left = 0, act: Move | 'hit' | '' = '', acting = 0, rest = 1.2, score = 0, best = 0, hearts = lives
  let frame = 0, last = 0, from: { x: number, y: number } | null = null, steps = 0

  function tell() { say('Score ' + score + '   Best ' + best + '   Lives ' + hearts) }
  function next() {
    call = moves[Math.floor(Math.random() * moves.length)]
    left = allowed(score)
  }
  function answer(move: Move) {
    if (rest > 0 || !left) return
    const good = move === call
    act = good ? move : 'hit'
    acting = .45
    left = 0
    rest = .6
    if (good) best = Math.max(best, ++score)
    else if (!--hearts) {
      say('Down in the dust! Score ' + score + ', best ' + best)
      score = 0
      hearts = lives
      rest = 2
      return
    }
    tell()
  }
  const down = (event: PointerEvent) => { from = { x: event.clientX, y: event.clientY } }
  // A swipe counts as soon as it is long enough, and a touch that ends without one is a shot.
  const move = (event: PointerEvent) => {
    if (!from || Math.abs(event.clientX - from.x) < swipe) return
    answer(event.clientX < from.x ? 'left' : 'right')
    from = null
  }
  const up = () => {
    if (from) answer('fire')
    from = null
  }
  const cancel = () => { from = null }
  const key = (event: KeyboardEvent) => {
    const chosen = ({ ArrowLeft: 'left', ArrowRight: 'right', ' ': 'fire' } as Record<string, Move>)[event.key]
    if (chosen) { event.preventDefault(); answer(chosen) }
  }

  const fill = (colour: string, x: number, y: number, w: number, h: number) => { pen.fillStyle = colour; pen.fillRect(x, y, w, h) }
  // 'aim' is 0 with the arm down and 1 with it out.
  function man(x: number, coat: string, hat: string, facing: number, lean: number, aim: number) {
    pen.save()
    pen.translate(x, ground)
    pen.rotate(lean)
    pen.scale(facing, 1)
    const stride = Math.sin(steps * 5) * 1
    fill('#26343f', -7, -24, 6, 24)
    fill('#2c3d4a', 1, -24, 6, 24)
    fill(coat, -9, -48 + stride, 18, 27)
    fill('#c8322b', -6, -50 + stride, 12, 4)
    fill('#c99a6b', -5, -60 + stride, 11, 11)
    fill(hat, -13, -62 + stride, 27, 3)
    fill(hat, -6, -69 + stride, 13, 8)
    pen.translate(5, -43 + stride)
    pen.rotate((1 - aim) * 1.25)
    fill(coat, 0, -3, 17, 6)
    fill('#9aa0a4', 17, -4, 11, 3)
    pen.restore()
  }
  function draw() {
    fill('#0d1216', 0, 0, wide, high)
    for (let i = 0; i < 6; i++) fill(i % 2 ? '#161c20' : '#12181b', i * 52 - 6, 20 + (i * 23) % 30, 50, high)
    for (let i = 0; i < 9; i++) fill('#ffc56e55', 14 + i * 33, 48 + (i * 37) % 60, 7, 9)
    fill('#2a2520', 0, ground, wide, high - ground)
    const part = left ? 1 - left / allowed(score) : 0, done = acting > 0 ? 1 - acting / .45 : 1
    const swing = Math.sin(Math.min(1, done) * Math.PI)
    const lean = act === 'left' ? -swing : act === 'right' ? swing : act === 'hit' ? -swing * .5 : 0
    if (left && call === 'fire' || act === 'fire') {
      pen.globalAlpha = act === 'fire' ? 1 - done : Math.min(1, part * 5)
      man(240, '#4b3b63', '#17131f', -1, act === 'fire' ? done * 1.3 : 0, part)
      pen.globalAlpha = 1
    } else if (left) {
      // A barrel rolls in from the side to get away from.
      const x = call === 'left' ? wide + 15 - part * 120 : -15 + part * 120
      pen.save()
      pen.translate(x, ground - 14)
      pen.rotate((call === 'left' ? -1 : 1) * part * 12)
      pen.fillStyle = '#7a4a24'
      pen.beginPath()
      pen.arc(0, 0, 14, 0, 7)
      pen.fill()
      fill('#b9b2a4', -14, -2, 28, 4)
      pen.restore()
    }
    man(150 + lean * 42, '#8a5a2b', '#5d3a1a', call === 'right' && left ? -1 : 1, lean * .5, act === 'fire' ? swing : 0)
    if (act === 'fire' && done < .5) {
      pen.fillStyle = '#ffe9a8'
      pen.beginPath()
      pen.arc(188, ground - 44, 9 - done * 12, 0, 7)
      pen.fill()
      fill('#ffe9a8', 192, ground - 45, 40, 1.5)
    }
    if (act === 'hit' && acting > 0) fill('#c8322b55', 0, 0, wide, high)
    if (!left) return
    pen.textAlign = 'center'
    pen.font = 'bold 20px system-ui, sans-serif'
    pen.fillStyle = call === 'fire' ? '#ff6a4d' : '#ffdf9c'
    pen.fillText(calls[call], wide / 2, 28)
    fill('#3b352a', 60, 38, 180, 4)
    fill('#ffae5c', 60, 38, 180 * (1 - part), 4)
  }
  function step(now: number) {
    frame = requestAnimationFrame(step)
    // A long gap between two frames counts as a short one, so a busy page never costs a life.
    const time = Math.min(1 / 30, Math.max(0, now - last) / 1000)
    last = now
    steps += time
    acting = Math.max(0, acting - time)
    if (!acting) act = ''
    if (rest > 0) {
      rest -= time
      if (rest <= 0) { next(); tell() }
    } else if ((left -= time) <= 0) {
      left = .001
      answer(call === 'fire' ? 'left' : 'fire')
    }
    draw()
  }
  addEventListener('pointerdown', down)
  addEventListener('pointermove', move)
  addEventListener('pointerup', up)
  addEventListener('pointercancel', cancel)
  addEventListener('keydown', key)
  say('Quick draw! Swipe away from trouble, tap to fire.')
  frame = requestAnimationFrame(now => { last = now; step(now) })
  return () => {
    cancelAnimationFrame(frame)
    removeEventListener('pointerdown', down)
    removeEventListener('pointermove', move)
    removeEventListener('pointerup', up)
    removeEventListener('pointercancel', cancel)
    removeEventListener('keydown', key)
  }
}
