// The help button under the settings gear: a small brick seal beside a line of words. Every few seconds the seal
// makes one small move, and now and then the line changes. The minus shrinks the card to its seal, and a press on
// the seal opens it again. The browser remembers which.
const moves = ['tilt', 'hop', 'pulse', 'turn', 'glow']
const lines = [
  'Remember this place? Help us bring it back!',
  'Every wall here was built by someone like you!',
  'Got a spare hour? Help us raise a wall!',
  'Old photo in a drawer? We need it!',
  'Lived there? Tell us what we got wrong!',
  'Your spare AI tokens and computer can lay bricks!',
  'A lost city is waiting for you!',
]

export function helpCity(card: HTMLElement) {
  const find = (name: string) => card.querySelector<HTMLElement>(name)!
  const say = find('small'), link = find('a'), mark = find('.mark'), fold = find('.fold'), seal = find('.seal')
  function shrink(small: boolean) {
    card.classList.toggle('small', small)
    link.hidden = fold.hidden = small
    seal.hidden = !small
    if (small) seal.append(mark)
    else link.prepend(mark)
  }
  function choose(small: boolean) {
    shrink(small)
    // The pressed button has just gone, so the keyboard moves to the one in its place.
    const next = small ? seal : fold
    next.focus()
    try { localStorage.setItem('help-city', small ? 'small' : 'open') } catch { /* Optional. */ }
  }
  fold.onclick = () => choose(true)
  seal.onclick = () => choose(false)
  try { shrink(localStorage.getItem('help-city') === 'small') } catch { /* Start open. */ }
  let move = '', line = 0, count = 0
  function nudge() {
    const others = moves.filter(m => m !== move)
    card.classList.remove('fresh')
    if (move) card.classList.remove(move)
    move = others[Math.floor(Math.random() * others.length)]
    // A new line with every fourth move, so there is time to read each one.
    const fresh = ++count % 4 === 0
    if (fresh) {
      line = (line + 1) % lines.length
      say.textContent = lines[line]
    }
    // Reading a size restarts the animation when the class goes back on.
    void card.offsetWidth
    card.classList.add(move)
    if (fresh) card.classList.add('fresh')
  }
  // Three to five seconds, and not while the page is out of sight.
  const later = () => setTimeout(() => { if (!document.hidden) nudge(); later() }, (3 + Math.random() * 2) * 1000)
  card.addEventListener('nudge', nudge)
  later()
}
