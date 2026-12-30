// What Mei's mother does while she reads. The body moves are NVIDIA MotionBricks clips at 30 Hz, made by
// tools/mum-motion.py. Each starts and ends in the reading pose, with quiet reading between.
import clips from '../../../../../components/characters/people/mum-idle.json'

export type Move = 'page' | 'neck' | 'window' | 'stretch' | 'hair'
// The order she does them in, and the quiet seconds before each.
const order: [Move, number][] = [['page', 5], ['window', 7], ['page', 6], ['neck', 8], ['page', 5], ['hair', 6], ['page', 7], ['stretch', 6]]
const moves = clips as unknown as Record<Move, number[][]> & { rise: number[][] }
export const rise = moves.rise
// How far the hands are from the book at most in each clip, so the game can tell how far along a reach is.
const reachOf = (frame: number[], side: 0 | 1) => Math.hypot(frame[6 + side * 3], frame[7 + side * 3], frame[8 + side * 3])
const peak = {} as Record<Move, number>
for (const [name] of order) peak[name] = Math.max(...moves[name].map(f => Math.max(reachOf(f, 0), reachOf(f, 1))))
const none = new Array<number>(12).fill(0)

export type Idle = {
  move: Move | null,
  // Seconds into the move, and how long it lasts.
  t: number, length: number,
  // Turns of the torso and the head (x, y, z each), then each wrist, as offsets from reading.
  frame: number[],
  // How far the free hand has gone towards where it is going, 0 to 1.
  away: number,
  // How far down the open pages her eyes have got, 0 to 1.
  read: number,
}

// Count only the quiet intervals between page turns. She starts partway through a spread.
function readingTime(index: number) {
  let seconds = 0
  for (let i = index; i < index + order.length; i++) {
    const [move, rest] = order[i % order.length]
    seconds += rest
    if (move === 'page') break
  }
  return seconds
}

// Her own clock: it waits in the quiet between moves while something else has her attention.
export function mumIdle() {
  let index = 0, waited = 0, at = -1
  let duration = readingTime(order.length - 1), since = duration - order[0][1]
  return function step(dt: number, hold: boolean): Idle {
    const [name, rest] = order[index]
    const clip = moves[name], length = (clip.length - 1) / 30
    if (at < 0) {
      if (!hold) {
        const elapsed = Math.min(dt, rest - waited)
        waited += elapsed
        since += elapsed
      }
      if (waited >= rest) at = 0
    } else {
      at += dt
      if (at >= length) {
        at = -1
        waited = 0
        index = (index + 1) % order.length
        if (name === 'page') {
          since = 0
          duration = readingTime(index)
        }
      }
    }
    const read = Math.min(1, since / duration)
    if (at < 0) return { move: null, t: 0, length: 0, frame: none, away: 0, read }
    const x = at * 30, i = Math.min(clip.length - 2, Math.floor(x))
    const frame = clip[i].map((v, c) => v + (clip[i + 1][c] - v) * (x - i))
    const away = Math.min(1, Math.max(reachOf(frame, 0), reachOf(frame, 1)) / peak[name])
    return { move: name, t: at, length, frame, away, read }
  }
}
