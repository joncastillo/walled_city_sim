// Write survey/city/objects.json: every object of the mapped city, under the map revision that first had it.
// Run after tools/city/build.py. For a new map, first add it to survey/city/revisions.json.
// node tools/city/city-objects.mjs
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { cityIds } from './city-ids.mjs'

const home = new URL('../../', import.meta.url), survey = new URL('world/kowloon/survey/city/', home)
const data = 'world/kowloon/ground/city/data/', out = new URL('objects.json', survey)
const { current, revisions } = JSON.parse(readFileSync(new URL('revisions.json', survey), 'utf8'))
const now = cityIds(name => JSON.parse(readFileSync(new URL(data + name + '.json', home), 'utf8')))
const since = new Map()
if (existsSync(out)) {
  for (const [map, ids] of Object.entries(JSON.parse(readFileSync(out, 'utf8')).objects)) for (const id of ids) since.set(id, Number(map))
} else {
  // First run: read the earlier maps from their commits.
  for (const { map, commit } of revisions) if (commit) {
    const old = cityIds(name => {
      try { return JSON.parse(execFileSync('git', ['show', commit + ':project/' + data + name + '.json'], { cwd: home, maxBuffer: 3e7, stdio: ['ignore', 'pipe', 'ignore'] })) } catch { return }
    })
    for (const id of old) if (!since.has(id)) since.set(id, map)
  }
}
const objects = Object.fromEntries(revisions.map(({ map }) => [map, []]))
for (const id of [...now].sort()) objects[since.get(id) ?? current].push(id)
const lists = Object.entries(objects).map(([map, ids]) => '"' + map + '":[\n' + ids.map(id => JSON.stringify(id)).join(',\n') + '\n]')
writeFileSync(out, '{"current":' + current + ',"objects":{\n' + lists.join(',\n') + '\n}}\n')
console.log('map revision ' + current + ': ' + revisions.map(({ map, title }) => objects[map].length + ' from map ' + map + ' (' + title + ')').join(', '))
