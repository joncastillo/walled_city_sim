// The first wheel step still scrolls normally. Once a section boundary
// is visible, a second step in the same direction moves to that section.
export function sectionScroll(page, header) {
  const sections = [...page.querySelectorAll(':scope > section')]
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let pending, settling = 0, goingUp
  function reset() {
    pending = undefined
    settling = 0
  }
  document.addEventListener('wheel', event => {
    const { deltaMode, deltaY, deltaX, timeStamp } = event
    const gutter = event.target === document.body || event.target === document.documentElement || event.target === page.parentElement
    if (!gutter && !page.contains(event.target)) return reset()
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
        Math.abs(deltaY) <= Math.abs(deltaX) || event.target.closest('select, input, textarea, [contenteditable]')) return reset()
    // Let small trackpad movements and their momentum scroll freely.
    if (deltaMode === 0 && Math.abs(deltaY) < 40) return reset()
    const up = deltaY < 0
    if (up !== goingUp) {
      reset()
      goingUp = up
    }
    if (timeStamp < settling) {
      event.preventDefault()
      return
    }

    // Short windows scroll the card itself. Tall windows scroll the document.
    const inside = page.scrollHeight > page.clientHeight + 1
    if (inside && gutter) return reset()
    const cardTop = inside ? page.getBoundingClientRect().top + page.clientTop : 0
    const top = Math.max(header.getBoundingClientRect().bottom + 12, cardTop)
    const bottom = inside ? Math.min(innerHeight, cardTop + page.clientHeight) : innerHeight
    // At an aligned heading, down looks for the next boundary and up uses this one.
    const edge = sections.findIndex((section, i) => i > 0 &&
      section.getBoundingClientRect().top > top + (up ? -1 : 1))
    if (edge < 1) return reset()
    // The first upward step can push the heading just below the viewport.
    if (sections[edge].getBoundingClientRect().top > bottom + 1 && !(up && pending === edge)) return reset()
    const target = sections[up ? edge - 1 : edge]
    const distance = target === sections[0] ? -(inside ? page.scrollTop : window.scrollY)
      : target.getBoundingClientRect().top - top
    if (up && distance >= -1) return reset()
    if (pending !== edge) {
      pending = edge
      return
    }

    event.preventDefault()
    pending = undefined
    // Let the scroll finish even if the wheel is still spinning.
    settling = timeStamp + (reduced.matches ? 100 : 500)
    const scroller = inside ? page : window
    scroller.scrollBy({ top: distance, behavior: reduced.matches ? 'instant' : 'smooth' })
  }, { passive: false })
  for (const event of ['resize', 'pointerdown', 'keydown', 'blur']) window.addEventListener(event, reset)
}
