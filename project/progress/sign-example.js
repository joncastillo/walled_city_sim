const steps = ['Black square sign', 'Round sign', 'Thread the hanging cords', 'Paint the sign red', 'Finished shop sign']

export function signExample(example) {
  const button = example.querySelector('button')
  const label = example.querySelector('.sign-label')
  const panel = example.closest('.about-panel')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let step = 0
  let visible = false
  let playing = true
  let timer

  function update() {
    clearTimeout(timer)
    example.dataset.step = String(step)
    label.textContent = steps[step]
    const finished = step === steps.length - 1
    button.textContent = reduced.matches ? finished ? 'Start over' : 'Next sign step'
      : finished ? 'Replay sign' : playing ? 'Pause sign' : 'Resume sign'
    if (!finished && playing && visible && !panel.inert && !reduced.matches) {
      timer = setTimeout(() => { step++; update() }, 1250)
    }
  }

  button.addEventListener('click', () => {
    if (reduced.matches) step = (step + 1) % steps.length
    else if (step === steps.length - 1) {
      step = 0
      playing = true
    } else playing = !playing
    update()
  })
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    update()
  }).observe(example)
  new MutationObserver(update).observe(panel, { attributeFilter: ['inert'] })
  reduced.addEventListener('change', update)
  update()
}
