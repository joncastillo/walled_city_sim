export function signExample(example) {
  const button = example.querySelector('button')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const label = example.querySelector('.sign-label')
  let timer
  function show(revised) {
    button.setAttribute('aria-pressed', String(revised))
    label.textContent = revised ? 'Revised sign' : 'Temporary sign'
  }
  const observer = new IntersectionObserver(([entry]) => {
    clearTimeout(timer)
    if (!entry.isIntersecting || entry.intersectionRatio < .5) return
    if (!reduced.matches && button.getAttribute('aria-pressed') === 'false') {
      timer = setTimeout(() => show(true), 1800)
    }
  }, { threshold: .5 })
  const panel = button.closest('.about-panel')
  function watch() {
    clearTimeout(timer)
    observer.disconnect()
    if (!panel.inert) observer.observe(button)
  }
  const changes = new MutationObserver(watch)
  changes.observe(panel, { attributes: true, attributeFilter: ['inert'] })
  watch()
  button.onclick = () => {
    changes.disconnect()
    observer.disconnect()
    clearTimeout(timer)
    show(button.getAttribute('aria-pressed') === 'false')
  }
}
