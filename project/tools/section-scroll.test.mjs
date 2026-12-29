import test from 'node:test'
import assert from 'node:assert/strict'
import { sectionScroll } from '../progress/section-scroll.js'

function pageAt(t, position, inside = false) {
  let at = position, now = 100
  const events = {}, moves = []
  const hear = (event, listener) => { events[event] = listener }
  const sections = [90, 1050, 2250].map(y => ({ getBoundingClientRect: () => ({ top: y - at }) }))
  const page = {
    contains: node => node === page, closest: () => null, querySelectorAll: () => sections,
    clientHeight: 600, scrollHeight: inside ? 2800 : 600, clientTop: 0,
    getBoundingClientRect: () => ({ top: 90 }), get scrollTop() { return inside ? at : 0 },
    scrollBy: move => { moves.push('panel'); at += move.top },
  }
  const view = { addEventListener: hear, get scrollY() { return inside ? 0 : at },
    scrollBy: move => { moves.push('page'); at += move.top } }
  const globals = { document: { addEventListener: hear }, window: view, innerHeight: 690, matchMedia: () => ({ matches: true }) }
  for (const [key, value] of Object.entries(globals)) {
    const saved = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { value, configurable: true })
    t.after(() => saved ? Object.defineProperty(globalThis, key, saved) : delete globalThis[key])
  }
  sectionScroll(page, { getBoundingClientRect: () => ({ bottom: 65 }) })
  function wheel(deltaY, extra = {}) {
    let stopped = false
    events.wheel({ target: page, deltaY, deltaMode: 0, deltaX: 0, timeStamp: now, ...extra,
      preventDefault() { stopped = true } })
    now += 200
    if (!stopped) at = Math.max(0, at + deltaY)
    return at
  }
  return { wheel, moves }
}

for (const panel of [true, false]) test('two wheel steps move down and back up on the ' + (panel ? 'panel' : 'page'), t => {
  const { wheel, moves } = pageAt(t, 500, panel)
  assert.equal(wheel(100), 600)
  const help = panel ? 960 : 973
  assert.equal(wheel(100), help)
  assert.equal(wheel(-100), help - 100)
  assert.equal(wheel(-100), 0)
  assert.deepEqual(moves, panel ? ['panel', 'panel'] : ['page', 'page'])
})

test('a tall section scrolls normally until its top is visible', t => {
  const { wheel, moves } = pageAt(t, 1300, true)
  for (const expected of [1200, 1100, 1000, 900, 800, 0]) assert.equal(wheel(-100), expected)
  assert.equal(moves.length, 1)
})

test('the first reverse step can push the leaderboard just out of view', t => {
  const { wheel } = pageAt(t, 1570, true)
  assert.equal(wheel(-100), 1470)
  assert.equal(wheel(-100), 960)
})

test('changing direction or using a modifier cancels the previous step', t => {
  const { wheel, moves } = pageAt(t, 960, true)
  wheel(-100)
  wheel(100)
  wheel(-100)
  wheel(-100, { ctrlKey: true })
  wheel(-100)
  assert.deepEqual(moves, [])
})
