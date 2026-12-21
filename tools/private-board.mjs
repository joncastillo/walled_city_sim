// Publish the references, cutouts and renders named by the scoring studies.
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { extname, resolve, sep } from 'node:path'

const setting = '.local/private-board-source.txt'
const source = existsSync(setting) ? readFileSync(setting, 'utf8').trim() : '.local'
const local = resolve(source)
const from = resolve(local, 'reviews/north-block'), to = 'dist/progress/studies'
if (existsSync(setting) && !existsSync(from)) throw Error('Private board source folder is missing')
const studies = []
const copy = (path, base = local) => {
  if (!path) return undefined
  // The hosted reference images are already on the site.
  if (/^\/(?:public\/)?references\/[a-z0-9-]+\.(jpg|png|webp)$/.test(path)) return path.replace(/^\/public\//, '/')
  const photoFolders = ['docs-project/research/photos', 'docs/research/photos']
  const prefix = typeof path === 'string' && ['/.local/', ...photoFolders.map(dir => '/' + dir + '/')].find(start => path.startsWith(start))
  if (!prefix) throw Error('Unexpected study image path')
  const root = prefix === '/.local/' ? base : photoFolders.map(dir => resolve(base, '..', dir)).find(existsSync)
  if (!root) throw Error('Missing research photos for ' + path)
  const file = resolve(root, path.slice(prefix.length)), kind = extname(file).toLowerCase()
  if (!file.startsWith(root + sep) || !/^\.(jpg|png|webp)$/.test(kind) || !existsSync(file)) throw Error('Missing or invalid study image: ' + path)
  const name = createHash('sha1').update(readFileSync(file)).digest('hex').slice(0, 16) + kind
  copyFileSync(file, to + '/img/' + name)
  return '/progress/studies/img/' + name
}
if (existsSync(from)) {
  mkdirSync(to + '/img', { recursive: true })
  for (const list of readdirSync(from).filter(name => /^studies-[a-z]+\.json$/.test(name))) {
    for (const study of JSON.parse(readFileSync(from + '/' + list, 'utf8'))) {
      studies.push({ ...study, photo: copy(study.photo), cutout: copy(study.cutout), sample: copy(study.sample) })
    }
  }
  if (existsSync(setting) && !studies.length) throw Error('Configured private board has no studies')
  writeFileSync(to + '/studies.json', JSON.stringify(studies))
}
// Each later edition of the progress page has its own list.
for (const { id } of JSON.parse(readFileSync('progress/editions.json', 'utf8'))) {
  // This checkout's own studies come before the configured folder.
  const base = [resolve('.local'), local].find(at => existsSync(resolve(at, 'reviews', id)))
  if (!base) continue
  const folder = resolve(base, 'reviews', id)
  mkdirSync(to + '/img', { recursive: true })
  const list = [], scores = folder + '/independent-scores.json'
  const checks = new Map((existsSync(scores) ? JSON.parse(readFileSync(scores, 'utf8')) : []).map(row => [row.key, row.independent_score]))
  for (const name of readdirSync(folder).filter(name => /^studies-[a-z]+(?:-[a-z]+)*\.json$/.test(name))) {
    for (const study of JSON.parse(readFileSync(folder + '/' + name, 'utf8')))
      list.push({ ...study, checked: checks.get(study.key || study.id), photo: copy(study.photo, base), cutout: copy(study.cutout, base), sample: copy(study.sample, base) })
  }
  writeFileSync(to + '/studies-' + id + '.json', JSON.stringify(list))
  console.log('Edition ' + id + ' studies copied: ' + list.length)
}
console.log('Private studies copied: ' + studies.length)
