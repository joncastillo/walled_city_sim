// The help button under the settings gear: a small brick seal beside a line of words. Every few seconds the seal
// makes one small move, and now and then the line changes.
const moves = ['tilt', 'hop', 'pulse', 'turn', 'glow']
const lines = [
  'These walls will not build themselves!',
  'Old photo in a drawer? We need it!',
  'Lived there? Tell us what we got wrong!',
  'Your spare AI tokens can lay bricks!',
  'A lost city is waiting for you!',
]

export function helpCity(button: HTMLAnchorElement) {
  const say = button.querySelector('small')!
  let move = '', line = 0, count = 0
  function nudge() {
    const others = moves.filter(m => m !== move)
    button.classList.remove('fresh')
    if (move) button.classList.remove(move)
    move = others[Math.floor(Math.random() * others.length)]
    // A new line with every fourth move, so there is time to read each one.
    const fresh = ++count % 4 === 0
    if (fresh) {
      line = (line + 1) % lines.length
      say.textContent = lines[line]
    }
    // Reading a size restarts the animation when the class goes back on.
    void button.offsetWidth
    button.classList.add(move)
    if (fresh) button.classList.add('fresh')
  }
  // Three to five seconds, and not while the page is out of sight.
  const later = () => setTimeout(() => { if (!document.hidden) nudge(); later() }, (3 + Math.random() * 2) * 1000)
  button.addEventListener('nudge', nudge)
  later()
}
