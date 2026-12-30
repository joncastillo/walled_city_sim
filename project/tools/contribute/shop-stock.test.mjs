import { test } from 'node:test'
import assert from 'node:assert/strict'
import { applyChoice, preview, quote, stock } from '../../progress/shop-stock.js'
import { existsSync } from 'node:fs'
import { avatarItems, backgrounds, characterAvatars, COLOURS, items } from './shop.js'

const shelves = stock(['dog', 'f1'])
const all = Object.values(shelves).flatMap(groups => groups.flatMap(group => group.goods))
const item = id => all.find(thing => thing.id === id)
const account = {
  name: 'tester', pic: 'face:dog', look: '{"emblem":"emblem-kite","background":"courtyard"}',
  earned_tokens: { left: 500, owned: ['colour:#55c7ae'] },
  coins: { left: 100, owned: ['emblem-kite'] },
}

test('the shop offers each priced item exactly once and only lists free items as free', () => {
  const prices = all.filter(row => row.price).map(row => [row.id, row.price]).sort()
  assert.deepEqual(prices, Object.entries({ ...avatarItems, ...items }).map(([id, row]) => [id, row.price]).sort())
  for (const key of COLOURS) assert.equal(item('colour:' + key).price, 0)
  for (const [key, row] of Object.entries(backgrounds)) assert.equal(item('background:' + key).price, row.price || 0)
  assert.equal(all.some(row => /poster/i.test(row.id)), false)
})

test('the character portraits are each available on their corresponding shelf', () => {
  const [free, featured] = shelves.avatars
  assert.ok(featured.goods.some(row => row.key === 'candywrap'))
  assert.ok(featured.goods.every(row => Object.hasOwn(characterAvatars, row.key)))
  assert.equal(item('face:streetb13'), undefined)
  for (const [key, entry] of Object.entries(characterAvatars)) {
    const id = 'face:' + key
    assert.equal(all.filter(row => row.id === id).length, 1)
    assert.equal(item(id).price, entry.price)
    assert.equal(item(id).name, entry.name)
    const shelf = entry.price ? featured : free
    assert.ok(shelf.goods.some(row => row.id === id))
    assert.ok(existsSync(new URL('../../progress/character-avatars/' + key + '.jpg', import.meta.url)))
  }
})

test('each tab starts with free items where available and increases in price across shelves', () => {
  for (const groups of Object.values(shelves)) {
    const prices = groups.flatMap(group => group.goods.map(row => row.price))
    assert.deepEqual(prices, [...prices].sort((a, b) => a - b))
  }
})

test('browsing does not change a saved look or mix the two balances', () => {
  const premium = item('face:f201')
  assert.equal(quote(null, premium).price, 500)
  assert.equal(quote(account, premium).left, 500)
  assert.equal(quote(account, item('hat-cap')).left, 100)
  assert.equal(quote(account, item('colour:#55c7ae')).price, 0)
  assert.equal(quote(account, item('face:dog')).inUse, true)
  assert.equal(preview(account, premium).pic, 'face:f201')
  assert.equal(preview(account, item('background:rooftop-loop')).look.background, 'rooftop-loop')
  assert.equal(quote(account, item('background:courtyard')).inUse, true)
  assert.equal(account.pic, 'face:dog')
})

test('a purchase is retained if applying it fails, then a retry only equips it', async () => {
  let person = account
  const calls = [], chosen = item('face:f201')
  async function post(path, body) {
    calls.push([path, body])
    if (path === 'buy') return { left: 0, owned: ['face:f201'] }
    if (calls.length === 2) throw Error('Try again')
    return { ...person, pic: 'face:' + body.face }
  }
  await assert.rejects(applyChoice(person, chosen, post, saved => { person = saved }), /Try again/)
  assert.equal(person.earned_tokens.left, 0)
  assert.equal(quote(person, chosen).owned, true)
  const saved = await applyChoice(person, chosen, post, assert.fail)
  assert.equal(saved.pic, 'face:f201')
  assert.deepEqual(calls, [['buy', { item: 'face:f201' }], ['profile', { face: 'f201' }], ['profile', { face: 'f201' }]])
})

test('unavailable or insufficient credit does not send a purchase, and free and owned items skip buying', async () => {
  await assert.rejects(applyChoice(account, item('hat-cap'), assert.fail), /balance/)
  await assert.rejects(applyChoice({ ...account, earned_tokens: null }, item('face:f201'), assert.fail), /balance/)
  for (const id of ['colour:#55c7ae', 'background:lamplight', 'face:f1']) {
    const chosen = item(id)
    const saved = await applyChoice(account, chosen, async (path, body) => {
      assert.equal(path, 'profile')
      assert.deepEqual(body, { [chosen.kind]: chosen.key })
      return preview(account, chosen)
    }, assert.fail)
    assert(quote(saved, chosen).inUse)
  }
})

test('buying, wearing and taking off accessories preserves the profile and other slots', async () => {
  let person = account
  const bought = item('hat-rattan')
  const post = async (path, body) => {
    if (path === 'buy') {
      assert.deepEqual(body, { item: 'hat-rattan' })
      return { left: 20, owned: ['hat-rattan', 'emblem-kite'] }
    }
    assert.equal(path, 'wear')
    assert.equal(body.emblem, 'emblem-kite')
    assert(!('background' in body))
    return { look: { ...body, background: 'courtyard' } }
  }
  person = await applyChoice(person, bought, post, saved => { person = saved })
  assert.equal(person.coins.left, 20)
  assert.equal(person.earned_tokens.left, 500)
  assert.equal(person.look.hat, 'hat-rattan')
  person = await applyChoice(person, bought, post, assert.fail)
  assert.deepEqual(person.look, { emblem: 'emblem-kite', background: 'courtyard' })
})
