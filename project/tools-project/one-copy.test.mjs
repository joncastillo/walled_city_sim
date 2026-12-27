import assert from 'node:assert/strict'
import test from 'node:test'
import { givesWay, onlyCopy } from '../../engine/one-copy.ts'
import { lastPlace } from '../../engine/last-place.ts'

const wait = () => new Promise(resolve => setTimeout(resolve, 30))
function page({ touch = true, search = '?start=alley', aside } = {}) {
  const store = new Map(), session = new Map(), seen = { reloads: 0, hidden: null }
  if (aside) session.set('set-aside', JSON.stringify(aside))
  const storage = map => ({ getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value),
    removeItem: key => map.delete(key) })
  Object.assign(globalThis, {
    location: { search, href: 'https://game.test/play' + search, reload: () => seen.reloads++ },
    localStorage: storage(store), sessionStorage: storage(session), matchMedia: () => ({ matches: touch }),
    document: { hidden: false, addEventListener: (_, fn) => { seen.look = fn }, removeEventListener() {},
      createElement: () => ({}) },
  })
  const status = { childNodes: ['Loading'], replaceChildren: (...parts) => { status.childNodes = parts } }
  return { session, seen, status }
}
async function newer(message) {
  const channel = new BroadcastChannel('game-copies')
  channel.postMessage(message)
  await wait()
  channel.close()
}

test('of two copies exactly one gives way', () => {
  const a = { at: 1, id: 'a' }, b = { at: 1, id: 'b' }, late = { at: 2, id: 'a' }
  assert.ok(givesWay(a, late) && !givesWay(late, a))
  assert.notEqual(givesWay(a, b), givesWay(b, a))
})

test('an older copy steps aside once, and a newer one stays', async () => {
  const { session, seen, status } = page()
  await onlyCopy(status)
  await newer({ at: 1, id: 'older' })
  assert.equal(seen.reloads, 0)
  await newer({ at: Date.now() + 1000, id: 'newer' })
  await newer({ at: Date.now() + 2000, id: 'newest' })
  assert.equal(seen.reloads, 1)
  assert.equal(JSON.parse(session.get('set-aside')).address, 'https://game.test/play?start=alley')
})

test('the copy that stepped aside waits for a tap and goes back to her place', async () => {
  const place = { x: 1, y: 2, z: 3, yaw: 4, pitch: .5 }
  const { session, status } = page({ aside: { address: 'https://game.test/play?start=alley', place } })
  let started = false
  const start = onlyCopy(status).then(() => { started = true })
  await wait()
  assert.equal(started, false)
  status.childNodes[1].onclick()
  await start
  assert.deepEqual(status.childNodes, ['Loading'])
  assert.equal(session.has('set-aside'), false)
  assert.equal(lastPlace().z, 3)
  await newer({ at: Date.now() + 1000, id: 'end' })
})

test('a tab behind the others starts when it is looked at', async () => {
  const { seen, status } = page()
  document.hidden = true
  let started = false
  const start = onlyCopy(status).then(() => { started = true })
  await wait()
  assert.equal(started, false)
  document.hidden = false
  seen.look()
  await start
  await newer({ at: Date.now() + 1000, id: 'end' })
})

test('computers, test walks and other addresses are left alone', async () => {
  for (const kind of [{ touch: false }, { search: '?walk=alley' }]) {
    const { seen, status } = page(kind)
    await onlyCopy(status)
    await newer({ at: Date.now() + 1000, id: 'newer' })
    assert.equal(seen.reloads, 0)
  }
  const { status } = page({ aside: { address: 'https://game.test/play?start=clinic', place: null } })
  await onlyCopy(status)
  await newer({ at: Date.now() + 1000, id: 'end' })
})
