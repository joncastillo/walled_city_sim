// Every object id of the mapped city, read from its data tables. A table that an older map did not have counts as empty.
export function cityIds(table) {
  const data = name => table(name) ?? []
  const ids = new Set()
  for (const { id, kind, feature } of data('walls')) {
    if (kind === 'cover') { ids.add('overhead/' + id); continue }
    if (kind === 'parapet' || kind === 'enclosure') ids.add('building/' + id + '/roof/' + (feature ?? 'parapet'))
    else for (const part of ['/walls', '/roof']) ids.add('building/' + id + part)
  }
  for (const { id, top } of data('finishes')) if (top.length) ids.add(id)
  for (const { id } of data('fixtures')) ids.add(id)
  for (const name of ['drains', 'runs', 'pipes', 'meters', 'party', 'aerials', 'leads', 'crossings', 'roof-life']) for (const { id } of data(name)) ids.add(id)
  for (const { id } of data('pipes')) for (const part of ['water-', 'gutter-', 'rain-', 'vent-', 'tank-']) ids.add(id.replace('soil-', part))
  for (const { id, levels } of data('balconies')) for (const level of levels) ids.add(id + '-' + level)
  for (const { id, serves } of data('meters')) {
    ids.add(id.replace('meters', 'main'))
    for (const [storey, homes] of serves) for (let k = 1; k <= homes; k++) ids.add(id + '/' + storey + '-' + k)
    for (const [storey] of serves) if (storey) ids.add(id.replace('meters', 'house-cable') + '/' + storey)
  }
  for (const { id, rows, lot, rail } of data('floors')) for (let i = lot.startsWith('over-') ? 1 : 0; i <= rows; i++) {
    ids.add(id + '/' + i)
    if (i && rail.length) ids.add('building/' + lot + '/stair-rail/' + i)
  }
  for (const { id, lot, windows } of data('compound')) {
    ids.add(id)
    windows.forEach((_, i) => ids.add('building/' + lot + '/walls/window-' + (i + 1)))
  }
  for (const name of ['greenery', 'paving', 'yards']) for (const { id } of data(name)) if (id) ids.add(id)
  data('settings').kerbs?.forEach((_, i) => { if (i) ids.add('ground/marks/' + i) })
  for (const door of data('doors')) ids.add('building/' + door.lot + '/walls/' + door.id)
  return ids
}
