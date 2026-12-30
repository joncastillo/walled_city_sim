import { cards } from './cards'
import { cowboy } from './cowboy'
import { pong } from './pong'
import { postman } from './postman'
import { mixed } from './mixed'

// Something to do on the loading screen: small games in a random order. When one is lost or finished, the next begins.
// The games are plain page elements, as loading needs all the memory and most of the time.
//
// To add a game, write a function like these and put it in the list. It fills 'box', says how it goes with 'say', calls
// 'over' with its last words when it is lost or finished, and returns a function that stops it. Take a touch at
// 'pointerdown': a click comes late while the page is busy.
export type WaitingGame = (box: HTMLElement, say: (words: string) => void, over: (words: string) => void, onInput?: () => void) => () => void
export const games: Record<string, WaitingGame> = { postman, cards, pong, cowboy }
// Time to read the last words.
const pause = 2600

export function waitingGame(root: HTMLElement) {
  const asked = new URLSearchParams(location.search).get('wait') ?? '', order = mixed(Object.keys(games))
  // ?wait=pong in the address starts with that one.
  if (order.includes(asked)) order.unshift(...order.splice(order.indexOf(asked), 1))
  const box = document.createElement('div'), words = document.createElement('p')
  const panel = document.createElement('div'), note = document.createElement('p')
  panel.className = 'waiting-panel'
  note.className = 'waiting-note'
  note.textContent = 'Loading the city into GPU memory takes time. Play a quick game while you wait.'
  words.className = 'waiting-words'
  panel.append(note, box, words)
  root.append(panel)
  let stop = () => {}, turn = 0, timer = 0
  const say = (text: string) => { words.textContent = text }
  // Keep the space above the controls so the game stays under the player's finger.
  let played = false, recentInput = -Infinity
  function onInput() {
    recentInput = performance.now()
    if (played) return
    played = true
    note.classList.add('played')
  }
  function play() {
    const name = order[turn++ % order.length]
    let ended = false
    stop()
    box.className = 'waiting ' + name
    box.replaceChildren()
    stop = games[name](box, text => { if (!ended) say(text) }, text => {
      if (ended) return
      ended = true
      say(text + ' Next game coming up...')
      timer = window.setTimeout(play, pause)
    }, onInput)
  }
  play()
  // The game ends when the street opens, or when the screen shows an error instead.
  const watch = setInterval(() => {
    if (!root.hidden && box.isConnected) return
    clearInterval(watch)
    clearTimeout(timer)
    stop()
    panel.remove()
  }, 500)
  return () => new Promise<void>(resolve => {
    // Leave a paint and a chance to process input before submitting the next batch.
    if (document.hidden || performance.now() - recentInput > 700) {
      setTimeout(resolve, 0)
      return
    }
    const fallback = setTimeout(() => {
      cancelAnimationFrame(frame)
      resolve()
    }, 45)
    const frame = requestAnimationFrame(() => {
      clearTimeout(fallback)
      setTimeout(resolve, 0)
    })
  })
}
