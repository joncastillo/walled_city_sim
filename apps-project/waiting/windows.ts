// The block has a blackout. A tap on a window lights it, and now and then one goes out again.
const across = 9, down = 4, every = 2600
const lamps = ['#ffc56e', '#ffdf9c', '#ffae5c', '#d9efe0']

export function windows(box: HTMLElement, say: (words: string) => void, over: (words: string) => void) {
  const lit = new Set<HTMLButtonElement>()
  const panes = Array.from({ length: across * down }, (_, i) => {
    const pane = document.createElement('button')
    pane.type = 'button'
    pane.setAttribute('aria-label', 'Window ' + (i + 1))
    // Homes do not all have the same lamp.
    pane.style.setProperty('--lamp', lamps[(i * 7 + (i >> 2)) % 4])
    return pane
  })
  function turn(pane: HTMLButtonElement, on: boolean) {
    lit[on ? 'add' : 'delete'](pane)
    pane.setAttribute('aria-pressed', String(on))
    if (lit.size === panes.length) over('The whole block is lit!')
    else say(lit.size ? lit.size + ' of ' + panes.length + ' homes have light' : 'Blackout! Tap the windows to light them.')
  }
  for (const pane of panes) {
    turn(pane, false)
    pane.onpointerdown = () => turn(pane, !lit.has(pane))
    pane.onkeydown = event => { if (event.key === 'Enter' || event.key === ' ') turn(pane, !lit.has(pane)) }
  }
  box.append(...panes)
  const fuse = setInterval(() => {
    const some = [...lit]
    if (some.length > 3 && some.length < panes.length) turn(some[Math.floor(Math.random() * some.length)], false)
  }, every)
  return () => clearInterval(fuse)
}
