// Pong against the house. Slide a finger or the mouse anywhere on the screen to move the lower bat. The ball waits when the page is busy:
// a long gap between two frames counts as a short one, so a stutter never loses a point. Three points to the house end it.
const wide = 300, high = 190, bat = 54, thick = 6, ball = 7, longest = 1 / 30, startSpeed = 120, most = 3

export function pong(box: HTMLElement, say: (words: string) => void, over: (words: string) => void) {
  const court = document.createElement('canvas'), pen = court.getContext('2d')!
  court.width = wide * 2
  court.height = high * 2
  court.setAttribute('role', 'img')
  court.setAttribute('aria-label', 'A game of pong')
  pen.scale(2, 2)
  box.append(court)
  let mine = wide / 2, house = wide / 2, x = 0, y = 0, goX = 0, goY = 0, won = 0, lost = 0, frame = 0, last = 0
  const within = (value: number) => Math.min(wide - bat / 2, Math.max(bat / 2, value))
  function serve(towards: number) {
    x = wide / 2
    y = high / 2
    goX = (Math.random() - .5) * startSpeed
    goY = towards * startSpeed
  }
  function score() { say(won || lost ? 'You ' + won + ', house ' + lost : 'Slide anywhere to move the lower bat.') }
  function back(middle: number, towards: number) {
    // Each return is a little faster. The edge of a bat sends the ball wide.
    goY = towards * Math.min(300, Math.abs(goY) * 1.05)
    goX = (x - middle) / (bat / 2) * 130
  }
  function step(now: number) {
    frame = requestAnimationFrame(step)
    const time = Math.min(longest, Math.max(0, now - last) / 1000)
    last = now
    x += goX * time
    y += goY * time
    if (x < ball / 2 && goX < 0 || x > wide - ball / 2 && goX > 0) goX = -goX
    house = within(house + Math.max(-95 * time, Math.min(95 * time, x - house)))
    const reach = bat / 2 + ball / 2
    if (goY > 0 && y > high - 12 - ball / 2 && y < high - 2 && Math.abs(x - mine) < reach) back(mine, -1)
    if (goY < 0 && y < 12 + ball / 2 && y > 2 && Math.abs(x - house) < reach) back(house, 1)
    if (y < -ball || y > high + ball) {
      if (y < 0) won++
      else lost++
      serve(y < 0 ? 1 : -1)
      score()
      if (lost === most) over('The house wins, ' + most + ' to ' + won + '.')
    }
    pen.fillStyle = '#0b0d0e'
    pen.fillRect(0, 0, wide, high)
    pen.fillStyle = '#3b352a'
    for (let dash = 4; dash < wide; dash += 14) pen.fillRect(dash, high / 2 - 1, 7, 2)
    pen.fillStyle = '#d9efe0'
    pen.fillRect(house - bat / 2, 12 - thick, bat, thick)
    pen.fillStyle = '#ffae5c'
    pen.fillRect(mine - bat / 2, high - 12, bat, thick)
    pen.fillStyle = '#ffdf9c'
    pen.fillRect(x - ball / 2, y - ball / 2, ball, ball)
  }
  const move = (event: PointerEvent) => {
    const edges = court.getBoundingClientRect()
    mine = within((event.clientX - edges.left) / edges.width * wide)
  }
  addEventListener('pointerdown', move)
  addEventListener('pointermove', move)
  serve(1)
  score()
  frame = requestAnimationFrame(now => {
    last = now
    step(now)
  })
  return () => {
    cancelAnimationFrame(frame)
    removeEventListener('pointerdown', move)
    removeEventListener('pointermove', move)
  }
}
