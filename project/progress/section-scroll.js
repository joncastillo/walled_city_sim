// Each section is a complete card. Inside it the browser owns ordinary scrolling.
// At the edge, one wheel step or one swipe bring in the next card.
const scrollPane = card => card.querySelector('[data-card-scroll]') || card
const atEdge = (card, direction) => direction < 0 ? card.scrollTop <= 1
  : card.scrollHeight - card.clientHeight - card.scrollTop <= 1
const editing = target => target.closest('select, input, textarea, [contenteditable]')

// A card swipe starts on a page with no document scroll. On iOS the
// browser can still take that swipe for pull-to-refresh before touchend.
// Leave actual scrolling, horizontal controls and pinch zoom to the browser.
function containPageDrags() {
  document.documentElement.dataset.welcomeCards = ''
  let drag
  document.addEventListener('touchstart', event => {
    drag = undefined
    if (event.touches.length !== 1) return
    const point = event.touches[0]
    const panes = []
    for (let node = event.target; node && node !== document.body; node = node.parentElement) {
      if (node.scrollHeight > node.clientHeight && /^(auto|scroll)$/.test(getComputedStyle(node).overflowY)) {
        panes.push(node)
      }
    }
    drag = { x: point.clientX, y: point.clientY, last: point.clientY, panes }
  }, { capture: true, passive: true })
  document.addEventListener('touchmove', event => {
    if (!drag || event.touches.length !== 1 || !event.cancelable || window.visualViewport?.scale > 1) return
    const point = event.touches[0]
    const dy = drag.last - point.clientY
    drag.last = point.clientY
    if (!dy || Math.abs(point.clientX - drag.x) > Math.abs(point.clientY - drag.y)) return
    if (drag.panes.some(node => !atEdge(node, Math.sign(dy)))) return
    event.preventDefault()
  }, { capture: true, passive: false })
  const reset = () => { drag = undefined }
  document.addEventListener('touchend', reset, true)
  document.addEventListener('touchcancel', reset, true)
}

export function sectionScroll(frame, destinations = {}) {
  const cards = [...frame.querySelectorAll('.city-page > section')]
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const video = frame.querySelector('video')
  function indicator(name, direction) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = name
    button.append(document.createElement('span'))
    button.onclick = () => {
      if (finish) return
      const card = scrollPane(cards[active])
      if (atEdge(card, direction)) turn(direction)
      else card.scrollBy({ top: direction * card.clientHeight * .85, behavior: reduced.matches ? 'instant' : 'smooth' })
    }
    return button
  }
  const up = indicator('scroll-up', -1)
  const more = indicator('scroll-more', 1)
  frame.prepend(up)
  frame.append(more)
  const contentSize = new ResizeObserver(updateHint)
  let active = -1, wheelDistance = 0, wheelAt = 0, settling = 0, touch, finish, resume = false

  function updateHint() {
    const card = scrollPane(cards[active])
    const top = atEdge(card, -1), bottom = atEdge(card, 1)
    up.ariaLabel = top ? 'Previous section' : 'Scroll up'
    up.disabled = top && !cards[active - 1]
    more.ariaLabel = bottom ? 'Next section' : 'Scroll down'
    more.disabled = bottom && !cards[active + 1]
  }

  function reset() {
    wheelDistance = wheelAt = 0
  }

  function show(index, animate = true) {
    if (index === active || !cards[index]) return
    finish?.()
    reset()
    const previous = cards[active], next = cards[index], direction = Math.sign(index - active)
    const moveFocus = previous?.contains(document.activeElement) || [up, more].includes(document.activeElement)
    if (video && index !== 0 && active <= 0) {
      // A direct link to a different card can arrive before the video has started.
      resume = active < 0 ? video.autoplay : !video.paused
      video.autoplay = false
      video.pause()
    }
    active = index
    document.body.dataset.pageBackground = next.id
    for (const [i, card] of cards.entries()) {
      card.inert = i !== active
      card.hidden = i !== active
    }
    const pane = scrollPane(next)
    pane.scrollTop = 0
    contentSize.disconnect()
    contentSize.observe(next)
    if (pane !== next) contentSize.observe(pane)
    for (const child of pane.children) contentSize.observe(child)
    updateHint()
    if (moveFocus) next.focus({ preventScroll: true })
    if (video && index === 0 && resume) video.play().catch(() => {})
    if (!animate || !previous || reduced.matches || !next.animate) return

    previous.classList.add('leaving')
    previous.hidden = false
    const span = next.offsetHeight + 12
    const timing = { duration: 420, easing: 'cubic-bezier(.22,.65,.27,1)', fill: 'both' }
    const move = (card, from, to) => card.animate([from, to].map(n =>
      ({ transform: 'translateY(' + n * span + 'px)' })), timing)
    const out = move(previous, 0, -direction), enter = move(next, direction, 0)
    finish = () => {
      enter.onfinish = null
      previous.hidden = true
      previous.classList.remove('leaving')
      enter.cancel()
      out.cancel()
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
    cards[active].dispatchEvent(new Event('cardchange'))
    settling = performance.now() + (reduced.matches ? 100 : 470)
  }

  frame.dataset.cards = ''
  containPageDrags()
  for (const card of cards) card.tabIndex = 0
  followLink()
  frame.addEventListener('scroll', event => {
    if (event.target === scrollPane(cards[active])) updateHint()
  }, true)
  window.addEventListener('hashchange', followLink)
  window.addEventListener('resize', () => { finish?.(); reset() })
  window.addEventListener('blur', reset)
  window.addEventListener('pointerdown', reset)

  document.addEventListener('wheel', event => {
    const { deltaMode, deltaY, deltaX, target } = event
    const card = scrollPane(cards[active]), direction = Math.sign(deltaY)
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
    if (!cards[active + direction]) return reset()
    event.preventDefault()
    // A line/page wheel event is one step. Add up small pixel events from a trackpad.
    const now = performance.now()
    if (now - wheelAt > 150 || Math.sign(wheelDistance) !== direction) reset()
    wheelAt = now
    wheelDistance += deltaY
    if (deltaMode || Math.abs(wheelDistance) >= 32) turn(direction)
  }, { passive: false })

  // Start a swipe at the edge. A swipe that just reaches the end should stop there.
  frame.addEventListener('touchstart', event => {
    touch = undefined
    if (event.touches.length !== 1 || window.visualViewport?.scale > 1 ||
        !scrollPane(cards[active]).contains(event.target) || editing(event.target)) return
    const point = event.touches[0], card = scrollPane(cards[active])
    touch = { x: point.clientX, y: point.clientY, up: atEdge(card, -1), down: atEdge(card, 1), card }
  }, { passive: true })
  frame.addEventListener('touchend', event => {
    if (!touch || touch.card !== scrollPane(cards[active]) || event.touches.length || finish) return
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
    const card = scrollPane(cards[active])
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
