// Each section is a complete card. Inside it the browser owns ordinary scrolling.
// At the edge, two deliberate wheel steps or one swipe bring in the next card.
const atEdge = (card, direction) => direction < 0 ? card.scrollTop <= 1
  : card.scrollHeight - card.clientHeight - card.scrollTop <= 1
const editing = target => target.closest('select, input, textarea, [contenteditable]')

export function sectionScroll(frame, destinations = {}) {
  const cards = [...frame.querySelectorAll('.city-page > section')]
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const video = frame.querySelector('video')
  const more = document.createElement('button')
  more.type = 'button'
  more.className = 'scroll-more'
  more.append(document.createElement('span'))
  frame.append(more)
  const contentSize = new ResizeObserver(updateHint)
  let active = -1, hinted = 0, settling = 0, touch, finish, resume = false

  function updateHint() {
    const bottom = atEdge(cards[active], 1)
    const label = bottom ? 'Next section' : 'Scroll down'
    if (more.ariaLabel !== label) more.ariaLabel = label
    more.hidden = bottom && !cards[active + 1]
  }

  more.onclick = () => {
    if (finish) return
    const card = cards[active]
    if (atEdge(card, 1)) turn(1)
    else card.scrollBy({ top: card.clientHeight * .85, behavior: reduced.matches ? 'instant' : 'smooth' })
  }

  function reset() {
    hinted = 0
  }

  function show(index, animate = true) {
    if (index === active || !cards[index]) return
    finish?.()
    reset()
    const previous = cards[active], next = cards[index], direction = Math.sign(index - active)
    const moveFocus = previous?.contains(document.activeElement)
    if (video && index !== 0 && active <= 0) {
      // A direct link to a different card can arrive before the video has started.
      resume = active < 0 ? video.autoplay : !video.paused
      video.autoplay = false
      video.pause()
    }
    active = index
    for (const [i, card] of cards.entries()) {
      card.inert = i !== active
      card.hidden = i !== active
    }
    next.scrollTop = 0
    contentSize.disconnect()
    contentSize.observe(next)
    for (const child of next.children) contentSize.observe(child)
    updateHint()
    if (moveFocus) next.focus({ preventScroll: true })
    if (video && index === 0 && resume) video.play().catch(() => {})
    if (!animate || !previous || reduced.matches || !next.animate) return

    previous.classList.add('leaving')
    previous.hidden = false
    const from = previous.offsetHeight, to = next.offsetHeight
    const span = Math.max(from, to) + 12
    const timing = { duration: 420, easing: 'cubic-bezier(.22,.65,.27,1)', fill: 'both' }
    const move = (card, from, to) => card.animate([from, to].map(n =>
      ({ transform: 'translateY(' + n * span + 'px)' })), timing)
    // Keep the whole frame centred as the two sections trade places.
    const resize = from === to ? null : next.parentElement.animate([{ height: from + 'px' }, { height: to + 'px' }], timing)
    const out = move(previous, 0, -direction), enter = move(next, direction, 0)
    finish = () => {
      enter.onfinish = null
      previous.hidden = true
      previous.classList.remove('leaving')
      enter.cancel()
      out.cancel()
      resize?.cancel()
      finish = undefined
    }
    enter.onfinish = finish
  }

  function followLink() {
    const hash = destinations[location.hash] || location.hash
    show(Math.max(0, cards.findIndex(card => '#' + card.id === hash)), active >= 0)
  }

  // Explicit links support Back. Wheel, keyboard and touch navigation do not add history entries.
  function turn(direction) {
    if (!cards[active + direction]) return
    show(active + direction)
    history.replaceState(history.state, '', '#' + cards[active].id)
    settling = performance.now() + (reduced.matches ? 100 : 470)
  }

  frame.dataset.cards = ''
  for (const card of cards) card.tabIndex = 0
  followLink()
  frame.addEventListener('scroll', event => {
    if (event.target === cards[active]) updateHint()
  }, true)
  window.addEventListener('hashchange', followLink)
  window.addEventListener('resize', () => { finish?.(); reset() })
  window.addEventListener('blur', reset)
  window.addEventListener('pointerdown', reset)

  document.addEventListener('wheel', event => {
    const { deltaMode, deltaY, deltaX, target } = event
    const card = cards[active], direction = Math.sign(deltaY)
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
        Math.abs(deltaY) <= Math.abs(deltaX) || editing(target)) return reset()
    const gutter = target === document.body || target === document.documentElement || target === frame.parentElement
    if (!gutter && !frame.contains(target)) return reset()
    if (performance.now() < settling || finish) {
      event.preventDefault()
      return
    }
    if (!atEdge(card, direction)) {
      reset()
      if (!card.contains(target)) {
        event.preventDefault()
        card.scrollTop += deltaY * (deltaMode === 1 ? 16 : deltaMode === 2 ? card.clientHeight : 1)
      }
      return
    }
    if (!cards[active + direction] || deltaMode === 0 && Math.abs(deltaY) < 40) return reset()
    event.preventDefault()
    if (hinted === direction) turn(direction)
    else {
      reset()
      hinted = direction
    }
  }, { passive: false })

  // Start a swipe at the edge. A swipe that just reaches the end should stop there.
  frame.addEventListener('touchstart', event => {
    touch = undefined
    if (event.touches.length !== 1 || !cards[active].contains(event.target) || editing(event.target)) return
    const point = event.touches[0], card = cards[active]
    touch = { x: point.clientX, y: point.clientY, up: atEdge(card, -1), down: atEdge(card, 1), card }
  }, { passive: true })
  frame.addEventListener('touchend', event => {
    if (!touch || touch.card !== cards[active] || event.touches.length || finish) return
    const point = event.changedTouches[0], dy = touch.y - point.clientY
    const edge = dy > 0 ? touch.down : touch.up
    if (edge && Math.abs(dy) > Math.max(60, Math.abs(point.clientX - touch.x) * 1.5)) turn(Math.sign(dy))
    touch = undefined
  }, { passive: true })
  frame.addEventListener('touchcancel', () => { touch = undefined })

  window.addEventListener('keydown', event => {
    reset()
    const { target, key } = event
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
        (target !== document.body && !frame.contains(target)) || editing(target)) return
    const card = cards[active]
    const direction = { ArrowDown: 1, ArrowUp: -1, PageDown: 1, PageUp: -1 }[key]
    if (target.closest('video, button')) return
    if ((key === 'Home' || key === 'End') && !card.contains(target)) {
      event.preventDefault()
      card.scrollTop = key === 'End' ? card.scrollHeight : 0
    }
    if (!direction) return
    if (key.startsWith('Page') && atEdge(card, direction) && cards[active + direction]) {
      event.preventDefault()
      if (!event.repeat && !finish) turn(direction)
    } else if (!card.contains(target)) {
      event.preventDefault()
      card.scrollTop += direction * (key.startsWith('Page') ? card.clientHeight * .9 : 50)
    }
  })
}
