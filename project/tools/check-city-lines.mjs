// Every wall, roof, roof part, fitting, cover, door, floor, drain, pipe and cable of the mapped city must find words from Mei.
// node --experimental-strip-types tools/check-city-lines.mjs
import { readdirSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { cityEntry } from '../game/documentary/city-parts.ts'

const read = path => JSON.parse(readFileSync(path, 'utf8'))
const data = name => read('world/kowloon/ground/city/data/' + name + '.json')
const lines = 'game/documentary/lines/'
const entries = new Set(readdirSync(lines).flatMap(file => read(lines + file).map(entry => entry.id)))
const ids = new Set()
for (const { id, kind, feature } of data('walls')) {
  if (kind === 'cover') { ids.add('overhead/' + id); continue }
  if (kind === 'parapet' || kind === 'enclosure') ids.add('building/' + id + '/roof/' + (feature ?? 'parapet'))
  else for (const part of ['/walls', '/roof']) ids.add('building/' + id + part)
}
for (const { id } of data('fixtures')) ids.add(id)
for (const name of ['drains', 'runs', 'pipes', 'meters', 'party', 'aerials', 'leads', 'crossings']) for (const { id } of data(name)) ids.add(id)
for (const { id } of data('pipes')) for (const part of ['water-', 'gutter-', 'rain-', 'vent-', 'tank-']) ids.add(id.replace('soil-', part))
for (const { id, levels } of data('balconies')) for (const level of levels) ids.add(id + '-' + level)
for (const { id } of data('meters')) for (const part of ['main', 'house-cable']) ids.add(id.replace('meters', part))
for (const { id, rows, lot, rail } of data('floors')) for (let i = 0; i <= rows; i++) {
  ids.add(id + '/' + i)
  if (i && rail.length) ids.add('building/' + lot + '/stair-rail/' + i)
}
for (const door of data('doors')) ids.add('building/' + door.lot + '/walls/' + door.id)

const used = {}
for (const id of ids) {
  const entry = cityEntry('lane-20261220/resident/' + id)
  assert.ok(entries.has(entry), id + ' has no words')
  used[entry] = (used[entry] ?? 0) + 1
}
assert.equal(cityEntry('home-aerials'), undefined)
console.log(ids.size + ' city ids, all with words'); console.log(used)
