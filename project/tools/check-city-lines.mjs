// Every wall, roof, roof part, fitting, cover, door, floor, drain, pipe and cable of the mapped city must find words from Mei.
// node --experimental-strip-types tools/check-city-lines.mjs
import { readdirSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { cityEntry } from '../game/documentary/city-parts.ts'
import { cityIds } from './city-ids.mjs'

const read = path => JSON.parse(readFileSync(path, 'utf8'))
const data = name => read('world/kowloon/ground/city/data/' + name + '.json')
const lines = 'game/documentary/lines/'
const entries = new Set(readdirSync(lines).flatMap(file => read(lines + file).map(entry => entry.id)))
const ids = cityIds(data)
const { current, objects } = read('world/kowloon/survey/city/objects.json')
assert.equal(current, read('world/kowloon/survey/city/revisions.json').current, 'Run tools/city-objects.mjs')
const listed = new Set(Object.values(objects).flat())
for (const id of ids) assert.ok(listed.has(id), id + ' has no map revision. Run tools/city-objects.mjs')
assert.equal(listed.size, ids.size, 'objects.json lists things that are gone. Run tools/city-objects.mjs')

const used = {}
for (const id of ids) {
  const entry = cityEntry('lane-20261220/resident/' + id)
  assert.ok(entries.has(entry), id + ' has no words')
  used[entry] = (used[entry] ?? 0) + 1
}
assert.equal(cityEntry('home-aerials'), undefined)
console.log(ids.size + ' city ids at map revision ' + current + ', all with words'); console.log(used)
