import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

export function publicChecklist() {
  return {
    name: 'public-checklist',
    resolveId(id) {
      if (id === 'virtual:checklist') return '\0checklist'
    },
    load(id) {
      if (id !== '\0checklist') return
      // Send only public fields to browsers. Keep paths, evidence and private comments local.
      const items = new Map()
      for (const file of ['history', 'pending', 'done']) {
        const path = resolve('docs-project/textures/' + file + '.md')
        this.addWatchFile(path)
        for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
          if (!line.startsWith('|')) continue
          const row = line.split('|').map(value => value.trim())
          const [date, key, name, state] = file === 'pending'
            ? [row[1], row[2], row[3], row[6]]
            : [row[4], row[1], row[2], file === 'done' ? 'Verified' : 'Recheck']
          if (!/^\d{4}-\d\d-\d\d$/.test(date)) continue
          if (!key || !name || !state || (file === 'pending' && row.length !== 8)) {
            throw Error('Invalid checklist row: ' + key)
          }
          let result
          if (file === 'done') {
            result = { criterion: 'Visual review', score: Number(row[3]), max: 100, scorer: 'Independent reviewer' }
          } else if (file === 'history') {
            result = { criterion: key === 'L1' ? 'Day and night lighting' : 'Texture similarity',
              score: Number(row[3]), max: 100, scorer: 'Legacy diagnostic', note: 'Visual review pending' }
          }
          if (!items.has(key) || items.get(key).date <= date) {
            items.set(key, { date, key, name, state, result, accepted: file === 'done' })
          }
        }
      }
      return 'export default ' + JSON.stringify([...items.values()].reverse())
    },
  }
}
