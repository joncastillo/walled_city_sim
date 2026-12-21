import test from 'node:test'
import assert from 'node:assert/strict'
import { history, archive } from './history.js'

const first = '2026-01-31', second = '2026-02-01'
const data = {
  events: [
    { task:'a', workflow:'layout', day:first, status:'open' },
    { task:'a', workflow:'layout', day:first, status:'working' },
    { task:'b', workflow:'research', day:first, status:'stalled' },
    { task:'c', workflow:'layout', day:first, status:'done' },
    { task:'a', workflow:'layout', day:second, status:'done' },
    { task:'c', workflow:'layout', day:second, status:'open' },
  ],
  photos:[{id:'one',day:first},{id:'two',day:second}],
  links:[{task:'a',photo:'one',day:second}],
}
test('last state each day, carryover, stalled and reopened tasks', () => {
  const log = history(data)
  assert.equal(log.dates[0].tasks.size,3)
  assert.equal(log.at(first).buckets.working[0].task,'a')
  assert.equal(log.at(first).buckets.done[0].task,'c')
  assert.equal(log.at(second).buckets.blocked[0].task,'b')
  assert.equal(log.at(second).buckets.open[0].task,'c')
  assert.equal(log.at(second).buckets.done[0].task,'a')
})
test('no future photos or links and no unrelated workflow evidence', () => {
  assert.equal(history(data).at(first).photos.length,1)
  const log = history(data,'layout')
  assert.equal(log.at(first).photos.length,0)
  assert.equal(log.at(second).photos.length,1)
  assert.equal(log.at(second).photos[0].related[0].task,'a')
  assert.equal(log.at(second).total,2)
})
test('legacy gallery deduplicates references and keeps provisional work open', () => {
  const log = history(archive([{key:'a',date:first,state:'Provisional'}],[{photo:'a'},{photo:'a'}]))
  assert.equal(log.at(first).photos.length,1)
  assert.equal(log.at(first).buckets.open.length,1)
})
