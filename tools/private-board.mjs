// Copies the private scoring studies (.local, never committed) into dist/private/ for the password gated part of the
// site (tools/private-gate.js). Only the images the studies name are copied.
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { extname, resolve } from 'node:path'

const from = '.local/reviews/north-block', to = 'dist/private'
const studies = []
if (existsSync(from)) {
  mkdirSync(to + '/img', { recursive: true })
  const copy = path => {
    if (typeof path !== 'string' || !path.startsWith('/.local/')) return undefined
    const file = resolve(path.slice(1)), kind = extname(file).toLowerCase()
    if (!file.startsWith(resolve('.local')) || !/^\.(jpg|png|webp)$/.test(kind) || !existsSync(file)) return undefined
    const name = createHash('sha1').update(readFileSync(file)).digest('hex').slice(0, 16) + kind
    copyFileSync(file, to + '/img/' + name)
    return '/private/img/' + name
  }
  for (const list of readdirSync(from).filter(name => /^studies-[a-z]+\.json$/.test(name))) {
    for (const study of JSON.parse(readFileSync(from + '/' + list, 'utf8'))) {
      studies.push({ ...study, photo: copy(study.photo), cutout: copy(study.cutout), sample: copy(study.sample) })
    }
  }
  writeFileSync(to + '/studies.json', JSON.stringify(studies))
}
console.log('Private studies copied: ' + studies.length)
