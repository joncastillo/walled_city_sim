// The first wheel step still scrolls normally. A second step once the end
// is visible brings the next section up to the top of the reading area.
export function sectionScroll(page, header) {
  const sections = [...page.querySelectorAll(':scope > section')].slice(1)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let pending, last = 0, settling = 0
  function reset() {
    pending = undefined
    settling = 0
  }
  document.addEventListener('wheel', event => {
    const { deltaMode, deltaY, deltaX, timeStamp } = event
    const gutter = event.target === document.body || event.target === document.documentElement || event.target === page.parentElement
    if (!gutter && !page.contains(event.target)) return reset()
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
        deltaY <= Math.abs(deltaX) || event.target.closest('select, input, textarea, [contenteditable]')) return reset()
    // Let small trackpad movements and their momentum scroll freely.
    if (deltaMode === 0 && deltaY < 40) return reset()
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
    const next = sections.find(section => section.getBoundingClientRect().top > top + 1)
    const edge = next?.getBoundingClientRect().top
    if (!next || edge > bottom + 1) return reset()
    if (pending !== next || timeStamp - last > 800) {
      pending = next
      last = timeStamp
      return
    }

    event.preventDefault()
    pending = undefined
    // Let the scroll finish even if the wheel is still spinning.
    settling = timeStamp + (reduced.matches ? 100 : 500)
    const scroller = inside ? page : window
    scroller.scrollBy({ top: edge - top, behavior: reduced.matches ? 'instant' : 'smooth' })
  }, { passive: false })
  for (const event of ['resize', 'pointerdown', 'keydown']) window.addEventListener(event, reset)
}
