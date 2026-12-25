// Find the two cards that are the same. The faces are words from the street's shop signs.
const faces = [
  ['\u9eb5', 'noodles'], ['\u8336', 'tea'], ['\u7259', 'dentist'], ['\u85e5', 'medicine'], ['\u7c73', 'rice'], ['\u9b5a', 'fish'],
]
const shownFor = 800

export function cards(box: HTMLElement, say: (words: string) => void) {
  let open: HTMLButtonElement[] = [], left = 0, turns = 0, timer = 0
  function close() {
    clearTimeout(timer)
    for (const card of open) show(card, false)
    open = []
  }
  function show(card: HTMLButtonElement, up: boolean) {
    const [sign, name] = faces[Number(card.dataset.face)]
    card.textContent = up ? sign : ''
    card.classList.toggle('up', up)
    card.setAttribute('aria-label', up ? name : 'Card, face down')
  }
  function pick(card: HTMLButtonElement) {
    if (card.classList.contains('up') && open.length < 2) return
    // A third card does not wait for the first two to turn back.
    if (open.length === 2) close()
    if (card.classList.contains('up')) return
    show(card, true)
    open.push(card)
    if (open.length < 2) return
    turns++
    if (open[0].dataset.face !== open[1].dataset.face) {
      timer = window.setTimeout(close, shownFor)
      return
    }
    for (const one of open) one.classList.add('found')
    say('Two signs for ' + faces[Number(card.dataset.face)][1] + '!')
    open = []
    if (--left) return
    say('All found in ' + turns + ' turns. Dealing again...')
    timer = window.setTimeout(deal, 2500)
  }
  function deal() {
    const deck = [...faces, ...faces].map((_, i) => i % faces.length)
    for (let i = deck.length - 1; i > 0; i--) {
      const other = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[other]] = [deck[other], deck[i]]
    }
    open = []
    turns = 0
    left = faces.length
    say('Find the shop signs that match.')
    box.replaceChildren(...deck.map(face => {
      const card = document.createElement('button')
      card.type = 'button'
      card.dataset.face = String(face)
      show(card, false)
      card.onpointerdown = () => pick(card)
      card.onkeydown = event => { if (event.key === 'Enter' || event.key === ' ') pick(card) }
      return card
    }))
  }
  deal()
  return () => clearTimeout(timer)
}
