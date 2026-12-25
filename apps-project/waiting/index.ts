import { cards } from './cards'
import { cowboy } from './cowboy'
import { pong } from './pong'
import { windows } from './windows'

// Something to do on the loading screen: one small game, picked at random.
// The games are plain page elements, as loading needs all the memory and most of the time.
//
// To add a game, write a function like these and put it in the list. It fills 'box', says how it goes with 'say', and
// returns a function that stops it. Take a touch at 'pointerdown': a click comes late while the page is busy.
export type WaitingGame = (box: HTMLElement, say: (words: string) => void) => () => void
const games: Record<string, WaitingGame> = { windows, cards, pong, cowboy }

export function waitingGame(root: HTMLElement) {
  const names = Object.keys(games), asked = names.indexOf(new URLSearchParams(location.search).get('wait') ?? '')
  const box = document.createElement('div'), words = document.createElement('p')
  // ?wait=pong in the address asks for one.
  const name = names[asked < 0 ? Math.floor(Math.random() * names.length) : asked]
  box.className = 'waiting ' + name
  words.className = 'waiting-words'
  root.append(box, words)
  const stop = games[name](box, text => { words.textContent = text })
  // The game ends when the street opens, or when the screen shows an error instead.
  const watch = setInterval(() => {
    if (!root.hidden && box.isConnected) return
    clearInterval(watch)
    stop()
    box.remove()
    words.remove()
  }, 500)
}
