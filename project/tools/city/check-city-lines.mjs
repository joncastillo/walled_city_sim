// Every wall, roof, roof part, fitting, cover, door, floor, drain, pipe and cable of the mapped city must find words from Mei.
// Each needs a description, and at least 80 percent need a fact or a story from Mei as well.
// node --experimental-strip-types tools/city/check-city-lines.mjs
import { readdirSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { cityEntry } from '../../game/documentary/city-parts.ts'
import { cityIds } from './city-ids.mjs'

const read = path => JSON.parse(readFileSync(path, 'utf8'))
const data = name => read('world/kowloon/ground/city/data/' + name + '.json')
const lines = 'game/documentary/lines/'
const entries = new Map(readdirSync(lines).flatMap(file => read(lines + file)).map(entry => [entry.id, entry.lines ?? []]))
const ids = cityIds(data)
const { current, objects } = read('world/kowloon/survey/city/objects.json')
assert.equal(current, read('world/kowloon/survey/city/revisions.json').current, 'Run tools/city/city-objects.mjs')
const listed = new Set(Object.values(objects).flat())
for (const id of ids) assert.ok(listed.has(id), id + ' has no map revision. Run tools/city/city-objects.mjs')
assert.equal(listed.size, ids.size, 'objects.json lists things that are gone. Run tools/city/city-objects.mjs')

const used = {}
let narrated = 0
for (const id of ids) {
  const entry = cityEntry('lane-20261220/resident/' + id)
  assert.ok(entries.has(entry), id + ' has no words')
  // The first line says what the thing is. A line told as a story does not count as a description.
  assert.ok(!entries.get(entry)[0].source.match(/\bstory/), entry + ' has no description')
  if (entries.get(entry).slice(1).length) narrated++
  used[entry] = (used[entry] ?? 0) + 1
}
assert.equal(cityEntry('home-aerials'), undefined)
const share = narrated / ids.size
assert.ok(share >= .8, 'Only ' + Math.round(share * 100) + ' percent of the city has narration')
console.log(ids.size + ' city ids at map revision ' + current + ', all described, ' + (share * 100).toFixed(1) + ' percent narrated'); console.log(used)
