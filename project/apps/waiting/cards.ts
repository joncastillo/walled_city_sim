import { mixed } from './mixed'
import type { WaitingGame } from './index'

// Each pair lights two shop windows. Across or down, a complete power line restores one fuse.
const shops = [
  ['\u9eb5', 'Noodles'], ['\u8336', 'Tea'], ['\u7259', 'Dentist'],
  ['\u85e5', 'Chemist'], ['\u7c73', 'Rice'], ['\u9b5a', 'Fish'],
]
const lines = [[0,1,2,3], [4,5,6,7], [8,9,10,11], [0,4,8], [1,5,9], [2,6,10], [3,7,11]]

export const cards: WaitingGame = (box, say, over, onInput) => {
  const deck = mixed([...shops.keys(), ...shops.keys()])
  const lit = new Set<number>()
  const meter = document.createElement('div')
  meter.className = 'meter'
  let turns = 0, fuses = 9, complete = 0, timer = 0, ended = false
  let open: number[] = []
  const windows = deck.map((face, i) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.onpointerdown = event => {
      if (event.button === 0) pick(i)
    }
    button.onclick = event => { if (!event.detail) pick(i) }
    button.dataset.face = String(face)
    return button
  })
  function show(i: number, up: boolean) {
    const card = windows[i], [symbol, title] = shops[deck[i]]
    const label = document.createElement('small')
    label.textContent = up ? title : String(301 - 100 * Math.floor(i / 4) + i % 4)
    card.replaceChildren(up ? symbol : '', label)
    card.classList.toggle('up', up)
    card.setAttribute('aria-label', up ? title : 'Shutter ' + label.textContent)
  }
  function status() {
    meter.textContent = 'POWER ' + fuses + '   /   LIT ' + lit.size + ' OF 12   /   ' + turns + ' TURNS'
  }
  function close() {
    clearTimeout(timer)
    for (const i of open) show(i, false)
    open = []
  }
  function pick(i: number) {
    if (ended || lit.has(i)) return
    if (open.length === 2) close()
    if (open.includes(i)) return
    onInput?.()
    open.push(i)
    show(i, true)
    if (open.length < 2) return
    turns++
    if (deck[open[0]] !== deck[i]) {
      fuses--
      status()
      if (!fuses) {
        ended = true
        over('Blackout! You lit ' + lit.size + ' of 12 shops.')
      } else {
        say('One fuse blown. Light a row or column to get it back.')
        timer = window.setTimeout(close, 850)
      }
      return
    }
    for (const n of open) {
      lit.add(n)
      windows[n].classList.add('found')
      windows[n].disabled = true
    }
    open = []
    const live = lines.filter(line => line.every(n => lit.has(n)))
    const bonus = live.length - complete
    complete = live.length
    fuses += bonus
    for (const line of live) for (const n of line) windows[n].classList.add('live')
    status()
    if (lit.size === 12) {
      ended = true
      over('Kwong Ming Street lights up! ' + turns + ' turns, ' + fuses + ' power left.')
    } else say(shops[deck[i]][1] + ' is open!' + (bonus ? ' Power +' + bonus : ' Find another pair.'))
  }
  box.replaceChildren(meter, ...windows)
  windows.forEach((_, i) => show(i, false))
  status()
  say('Match shop signs. Full rows and columns restore power.')
  return () => { ended = true; clearTimeout(timer) }
}
