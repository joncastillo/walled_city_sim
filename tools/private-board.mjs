// Copies the private scoring studies (.local, never committed) into dist/private/ for the password gated part of the
// site (tools/private-gate.js). Only the images the studies name are copied.
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { extname, resolve, sep } from 'node:path'

const setting = '.local/private-board-source.txt'
const source = existsSync(setting) ? readFileSync(setting, 'utf8').trim() : '.local'
const local = resolve(source)
const from = resolve(local, 'reviews/north-block'), to = 'dist/private'
if (existsSync(setting) && !existsSync(from)) throw Error('Private board source folder is missing')
const studies = []
const copy = path => {
  if (!path) return undefined
  const prefix = typeof path === 'string' && ['/docs/research/photos/', '/.local/'].find(start => path.startsWith(start))
  if (!prefix) throw Error('Unexpected study image path')
  const root = prefix === '/.local/' ? local : resolve(local, '../docs/research/photos')
  const file = resolve(root, path.slice(prefix.length)), kind = extname(file).toLowerCase()
  if (!file.startsWith(root + sep) || !/^\.(jpg|png|webp)$/.test(kind) || !existsSync(file)) throw Error('Missing or invalid study image: ' + path)
  const name = createHash('sha1').update(readFileSync(file)).digest('hex').slice(0, 16) + kind
  copyFileSync(file, to + '/img/' + name)
  return '/private/img/' + name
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
  const folder = resolve(local, 'reviews', id)
  if (!existsSync(folder)) continue
  mkdirSync(to + '/img', { recursive: true })
  const list = []
  for (const name of readdirSync(folder).filter(name => /^studies-[a-z]+\.json$/.test(name))) {
    for (const study of JSON.parse(readFileSync(folder + '/' + name, 'utf8')))
      list.push({ ...study, photo: copy(study.photo), cutout: copy(study.cutout), sample: copy(study.sample) })
  }
  writeFileSync(to + '/studies-' + id + '.json', JSON.stringify(list))
  console.log('Edition ' + id + ' studies copied: ' + list.length)
}
console.log('Private studies copied: ' + studies.length)
