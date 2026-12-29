import type { WaitingGame } from './index'
import { night } from './night'
// Pong against the house. Slide a finger or the mouse anywhere on the screen to move the lower bat. The ball waits when the page is busy:
// a long gap between two frames counts as a short one, so a stutter never loses a point. First to three wins.
const wide = 300, high = 190, bat = 54, thick = 6, ball = 10, longest = 1 / 30, startSpeed = 148, most = 3

export const pong: WaitingGame = (box, say, over, onInput) => {
  const court = document.createElement('canvas'), pen = court.getContext('2d')!
  court.width = wide * 2
  court.height = high * 2
  court.setAttribute('role', 'img')
  court.setAttribute('aria-label', 'A game of pong')
  pen.scale(2, 2)
  box.append(court)
  let mine = wide / 2, house = wide / 2, x = 0, y = 0, goX = 0, goY = 0, won = 0, lost = 0, frame = 0, last = 0
  let bonus = 0, target = 86, rally = 0
  const within = (value: number) => Math.min(wide - bat / 2, Math.max(bat / 2, value))
  function serve(towards: number) {
    bonus = rally = 0
    x = wide / 2
    y = high / 2
    goX = (Math.random() - .5) * startSpeed
    goY = towards * startSpeed
  }
  function score() {
    say(won || lost || rally ? 'You ' + won + ' / House ' + lost + ' / Rally ' + rally : 'Slide to return. Hit the ring for a wider bat.')
  }
  function back(middle: number, towards: number) {
    // Each return is a little faster. The edge of a bat sends the ball wide.
    rally++
    score()
    goY = towards * Math.min(300, Math.abs(goY) * 1.05)
    goX = (x - middle) / (bat / 2) * 130
    if (towards > 0 && Math.abs(goX) < 20) goX = x > wide / 2 ? -58 : 58
  }
  function step(now: number) {
    frame = requestAnimationFrame(step)
    const time = Math.min(longest, Math.max(0, now - last) / 1000)
    last = now
    x += goX * time
    y += goY * time
    if (x < ball / 2 && goX < 0 || x > wide - ball / 2 && goX > 0) goX = -goX
    bonus = Math.max(0, bonus - time)
    if (goY < 0 && Math.hypot(x - target, y - high / 2) < 19) {
      bonus = 5
      target = wide - target
    }
    house = within(house + Math.max(-90 * time, Math.min(90 * time, x - house)))
    const reach = bat / 2 + ball / 2
    if (goY > 0 && y > high - 12 - ball / 2 && y < high - 2 && Math.abs(x - mine) < reach + (bonus ? 14 : 0)) back(mine, -1)
    if (goY < 0 && y < 12 + ball / 2 && y > 2 && Math.abs(x - house) < reach) back(house, 1)
    if (y < -ball || y > high + ball) {
      if (y < 0) won++
      else lost++
      serve(y < 0 ? 1 : -1)
      score()
      if (Math.max(lost,won) === most) {
        cancelAnimationFrame(frame)
        over((won === most ? 'You win!' : 'House wins!') + ' ' + won + ' to ' + lost)
        return
      }
    }
    night(pen, high, now / 1000)
    pen.fillStyle = '#0c0c24aa'
    pen.fillRect(0,0,wide,high)
    pen.fillStyle = '#ffffff55'
    for (let dash = 4; dash < wide; dash += 14) pen.fillRect(dash, high / 2 - 1, 7, 2)
    pen.beginPath()
    pen.strokeStyle = '#ffcd61'
    pen.lineWidth = 2
    pen.arc(target,high/2,16,0,7)
    pen.stroke()
    pen.fillStyle = '#66ffde'
    pen.fillRect(house - bat / 2, 12 - thick, bat, thick)
    pen.fillStyle = bonus ? '#ffd65b' : '#ff7080'
    const width = bat + (bonus ? 28 : 0)
    pen.fillRect(mine - width / 2, high - 12, width, thick)
    pen.fillStyle = '#ffe1a3'
    pen.beginPath()
    pen.arc(x,y,ball/2,0,7)
    pen.fill()
    pen.fillStyle = '#d57131'
    pen.fillRect(x,y,3,2)
  }
  const key = (event: KeyboardEvent) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      onInput?.()
      mine = within(mine + (event.key === 'ArrowLeft' ? -16 : 16))
      event.preventDefault()
    }
  }
  addEventListener('keydown', key)
  const move = (event: PointerEvent) => {
    const edges = court.getBoundingClientRect()
    const next = within((event.clientX - edges.left) / edges.width * wide)
    if (event.type === 'pointerdown' || next !== mine) onInput?.()
    mine = next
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
    removeEventListener('keydown', key)
    removeEventListener('pointerdown', move)
    removeEventListener('pointermove', move)
  }
}
