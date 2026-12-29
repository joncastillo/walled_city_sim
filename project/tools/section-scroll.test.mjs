import test from 'node:test'
import assert from 'node:assert/strict'
import { sectionScroll } from '../progress/section-scroll.js'

function page(t, hash = '') {
  const events = {}
  const hear = (event, fn) => { events[event] = fn }
  const target = { closest: () => null }
  const cards = [600, 1050, 600].map(scrollHeight => ({
    ...target, scrollHeight, clientHeight: 600, scrollTop: 0,
    contains(element) { return element === this },
    focus() { document.activeElement = this },
  }))
  const links = ['#city', '#help', '#leaderboard'].map(hash => ({
    ...target, hash, addEventListener() {},
    setAttribute(name, value) { this[name] = value }, removeAttribute(name) { delete this[name] },
  }))
  const frame = {
    dataset: {}, addEventListener: hear, querySelector: () => null,
    contains: node => cards.includes(node) || links.includes(node),
    querySelectorAll: selector => selector.endsWith('section') ? cards : links,
  }
  let now = 0
  const globals = {
    document: { addEventListener: hear, body: target }, window: { addEventListener: hear },
    location: { hash }, history: { replaceState: (_, __, hash) => { location.hash = hash } },
    performance: { now: () => now }, matchMedia: () => ({ matches: true }),
  }
  for (const [key, value] of Object.entries(globals)) {
    const saved = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { value, configurable: true })
    t.after(() => saved ? Object.defineProperty(globalThis, key, saved) : delete globalThis[key])
  }
  sectionScroll(frame, { '#memory': 'memory' })
  const active = () => cards.find(card => !card.hidden)
  function wheel(deltaY, extra) {
    let stopped = false
    events.wheel({ target: active(), deltaY, deltaMode: 0, deltaX: 0, ...extra,
      preventDefault() { stopped = true } })
    now += 200
    return stopped
  }
  return { cards, links, events, wheel, active }
}

test('two steps turn a card either way, only after already reaching the edge', t => {
  const { cards, links, wheel, active } = page(t)
  assert.equal(wheel(-110), false)
  assert.equal(wheel(110), true)
  assert.equal(links[1]['data-next'], '')
  assert.equal(active(), cards[0])
  wheel(110)
  assert.equal(location.hash, '#help')
  assert.equal(links[1]['aria-current'], 'location')
  assert.equal(links[1]['data-next'], undefined)
  assert.equal(wheel(110), false)
  cards[1].scrollTop = 450
  wheel(110)
  assert.equal(active(), cards[1])
  wheel(110)
  assert.equal(active(), cards[2])
  assert.equal(wheel(110), false)
  wheel(-110)
  wheel(-110)
  assert.equal(active(), cards[1])
  assert.equal(cards[1].scrollTop, 0)
  wheel(-110)
  wheel(-110)
  assert.equal(active(), cards[0])
})

test('direction changes, small movements, controls and the side panel clear the hint', t => {
  const { cards, wheel, active } = page(t, '#help')
  for (const event of [{ ctrlKey: true }, { deltaX: 180 }, { deltaY: -3 }, { deltaY: 90 },
    { target: { closest: () => true } }, { target: { closest: () => null } }]) {
    wheel(-100)
    assert.equal(wheel(-100, event), false)
    assert.equal(active(), cards[1])
  }
  wheel(-2, { deltaMode: 1 })
  assert.equal(active(), cards[1])
  wheel(-2, { deltaMode: 1 })
  assert.equal(active(), cards[0])
})

test('deep links, navigation history and Page Up move focus out of the outgoing card', t => {
  const { cards, links, events, active } = page(t, '#memory')
  assert.equal(active(), cards[1])
  document.activeElement = cards[1]
  location.hash = '#leaderboard'
  events.hashchange()
  assert.equal(document.activeElement, cards[2])
  events.keydown({ key: 'PageUp', target: cards[2], preventDefault() {} })
  assert.equal(document.activeElement, cards[1])
  assert.equal(cards[2].inert, true)
  assert.equal(links[2]['aria-current'], undefined)
  assert.equal(links[1]['aria-current'], 'location')
})

test('a swipe that only reaches the edge does not also switch cards', t => {
  const { cards, events, active } = page(t, '#help')
  const swipe = () => {
    events.touchstart({ touches: [{ clientX: 100, clientY: 220 }], target: active() })
    cards[1].scrollTop = 450
    events.touchend({ touches: [], changedTouches: [{ clientX: 120, clientY: 40 }] })
  }
  swipe()
  assert.equal(active(), cards[1])
  swipe()
  assert.equal(active(), cards[2])
})
