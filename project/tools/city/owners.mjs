// Print just the additions for hierarchy extend. Retained geometry keeps its owners.
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const root = new URL('../../world/kowloon/', import.meta.url)
const data = name => JSON.parse(readFileSync(new URL(name + '.json', root), 'utf8'))
const table = name => data('ground/city/data/' + name)
const base = 'world/kowloon/ground/city/'
const words = id => id.split('-').join(' ')

export function owners(scene) {
  if (scene !== 'lane-20261220') throw new Error('Use the original lane')
  const map = new Map()
  function add(parent, key, kind, name, file, draft) {
    const id = parent + '/' + key
    const row = { id, parent, kind, name }
    if (file) row.module = base + file
    if (draft) row.draft = draft
    if (map.has(id) && JSON.stringify(map.get(id)) !== JSON.stringify(row)) throw Error('Conflicting owner ' + id)
    map.set(id, row)
    return id
  }
  const area = add(scene, 'resident', 'area', 'Resident plan')
  const buildings = add(area, 'building', 'area', 'Buildings on the resident plan and the estate')
  const streets = add(area, 'street', 'area', 'Streets and courtyards')
  const passages = add(area, 'overhead', 'area', 'Covered lanes')
  for (const { id, name } of data('survey/city/streets').streets)
    add(streets, id, 'area', name, 'street.ts')

  // The tap is a location study. The working tap in the occupied lane is separate.
  add(streets + '/tai-chang', 'standpipe', 'fixture', 'Standpipe beside No. 8, provisional', 'street.ts', 'prop')
  for (const row of table('walls')) {
    const id = row.id, label = words(id)
    if (row.kind === 'cover') {
      add(passages, id, 'ceiling', 'Passage cover at ' + label, 'masonry.ts', 'room')
      continue
    }
    const owner = add(buildings, id, 'building', label, 'masonry.ts')
    add(owner, 'walls', 'wall', label + ' exterior shell', 'masonry.ts')
    const roof = add(owner, 'roof', 'roof', label + ' deck', 'masonry.ts')
    if (row.kind === 'parapet')
      add(roof, 'parapet', 'fixture', label + ' parapet', 'masonry.ts', 'prop')
    if (row.kind === 'enclosure') {
      if (!row.feature) throw Error('Missing enclosure ID at ' + id)
      add(roof, row.feature, 'fixture', label + ' ' + words(row.feature), 'masonry.ts', 'prop')
    }
  }
  for (const { id, lot } of table('finishes')) {
    if (id.endsWith('/added-storeys'))
      add(buildings + '/' + lot, 'added-storeys', 'wall', words(lot) + ' added storeys', 'masonry.ts')
  }
  for (const { id, lot, floor } of table('window-units')) {
    add(buildings + '/' + lot + '/walls', id.split('/').at(-1), 'fixture',
      words(lot) + ' ' + floor + '/F window air conditioner, inferred', 'window-units.ts', 'prop')
  }
  for (const { id, lot, floor, kind } of table('window-drying')) {
    add(buildings + '/' + lot + '/walls', id.split('/').at(-1), 'fixture',
      words(lot) + ' ' + floor + '/F window drying ' + kind + ', inferred', 'window-drying.ts', 'prop')
  }
  for (const { id, lot, floor } of table('balcony-doors')) {
    add(buildings + '/' + lot + '/walls', id.split('/').at(-1), 'fixture',
      words(lot) + ' ' + floor + '/F balcony door, inferred', 'balcony-doors.ts', 'prop')
  }
  for (const { id, lot } of table('doors')) {
    add(buildings + '/' + lot + '/walls', id, 'fixture',
      words(lot) + ' entrance ' + id + ', provisional door', 'masonry.ts', 'prop')
  }
  for (const { id, lot, name } of table('fixtures')) {
    const split = id.lastIndexOf('/')
    add(area + '/' + id.slice(0, split), id.slice(split + 1), 'fixture',
      words(lot) + ' ' + name, 'fittings.ts', 'prop')
  }
  const listed = new Set([scene])
  for (const { id, parent } of map.values()) {
    if (!listed.has(parent)) throw Error('Missing parent for ' + id)
    listed.add(id)
  }
  return [...map.values()]
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(owners(process.argv[2])))
