// Keep every ID, even if several publications use identical pixels.
export const groups = {
  originals:'References', book:'Books', film:'Film stills', survey:'Survey sheets',
  cutout:'Cutouts', review:'Review images', all:'Everything',
}
export const labels = {
  source:'Scene source', library:'Library', book:'Book scan', film:'Film still',
  survey:'Survey sheet', cutout:'Cutout', review:'Review image',
}
export const normalize = s => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()

export function index(rows) {
  const byHash = new Map()
  for (const row of rows) {
    const key = row.hash || row.id
    const item = byHash.get(key) || { rows:[], types:new Set(['all']), text:'' }
    item.rows.push(row)
    item.types.add(row.type)
    if (!['review','cutout'].includes(row.type)) item.types.add('originals')
    const parts = [row.id,row.source,row.scene,row.year,row.description,row.purpose,row.caption,...row.letters]
    item.text += ' ' + normalize(parts.filter(Boolean).join(' '))
    if (!item.year) item.year = String(row.year ?? '').match(/\b(?:19|20)\d\d\b/)?.[0]
    if (row.letters.some(l => !l.startsWith('Unverified OCR.') && !l.startsWith('Text examined.'))) item.checked = true
    byHash.set(key,item)
  }
  return [...byHash.values()]
}

export function results(items, {group, scope, order, search}) {
  const words = normalize(search).split(' ')
  const list = []
  for (const item of items) {
    if (!item.types.has(group) || !words.every(w => item.text.includes(w))) continue
    const row = item.rows.find(r => (!scope || (r.scene || 'library') === scope) &&
      (group === 'all' || (group === 'originals' ? !['cutout','review'].includes(r.type) : r.type === group)))
    if (row) list.push({...item,row})
  }
  return list.sort((a,b) => {
    if (order === 'year' || order === 'recent') {
      const k = order === 'year' ? 1 : -1
      const d = (a.year ? k * a.year : Infinity) - (b.year ? k * b.year : Infinity)
      if (d) return d
    }
    if (order === 'read' && Boolean(a.checked) !== Boolean(b.checked)) return a.checked ? -1 : 1
    return a.row.id.localeCompare(b.row.id, 'en', {numeric:true})
  })
}
