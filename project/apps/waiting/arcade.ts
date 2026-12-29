import { games as waitingGames, type WaitingGame } from './index'
import { quiz } from './quiz'

const games: Record<string, WaitingGame> = { ...waitingGames, quiz }

const query = new URLSearchParams(location.search).get('game') || 'cards'
const name = Object.hasOwn(games, query) ? query : 'cards'
const box = document.querySelector<HTMLElement>('#play')!
const words = document.querySelector<HTMLElement>('.waiting-words')!
const restart = document.querySelector('button')!
const current = document.querySelector<HTMLAnchorElement>('nav a[href="?game=' + name + '"]')!
current.setAttribute('aria-current', 'page')
box.className = 'waiting ' + name

// Only the play area should handle gestures. Let the rest of the page scroll normally.
for (const area of document.querySelectorAll('header,nav,footer')) {
  for (const type of ['pointerdown', 'pointerup', 'pointermove', 'keydown']) {
    area.addEventListener(type, event => event.stopPropagation())
  }
}
let stop = () => {}
function play() {
  stop()
  restart.blur()
  restart.textContent = 'Restart'
  box.replaceChildren()
  const say = (text: string) => { words.textContent = text }
  stop = games[name](box, say, result => {
    say(result)
    stop()
    restart.textContent = 'Play again'
  })
}
restart.onclick = play
play()
