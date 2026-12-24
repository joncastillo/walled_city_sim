// The red button under the settings gear. Every few minutes it moves, with a new line, to catch the eye.
const moves = ['shake', 'bounce', 'swing', 'beat', 'flip']
const lines = [
  'These walls will not build themselves!',
  'Old photo in a drawer? We need it!',
  'Lived there? Tell us what we got wrong!',
  'Your spare AI tokens can lay bricks!',
  'A lost city is waiting for you!',
]

export function helpCity(button: HTMLAnchorElement) {
  const say = button.querySelector('small')!
  let move = '', line = 0
  function nudge() {
    const others = moves.filter(m => m !== move)
    if (move) button.classList.remove(move)
    move = others[Math.floor(Math.random() * others.length)]
    line = (line + 1) % lines.length
    say.textContent = lines[line]
    // Reading a size restarts the animation when the class goes back on.
    void button.offsetWidth
    button.classList.add(move)
  }
  // Three to five minutes, and not while the page is out of sight.
  const later = () => setTimeout(() => { if (!document.hidden) nudge(); later() }, (180 + Math.random() * 120) * 1000)
  button.addEventListener('nudge', nudge)
  later()
}
