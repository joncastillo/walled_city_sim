// Only reviewed editions of the existing public gallery may ship.
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const approved = {
  'studies.json': '90d1c6f2ed842cece2a0ddc08d0a341c0693594456af35c61477778ba8652396',
  'studies-lane-20261220.json': 'b3c351be8d8d5310b8b5e49deef3dc7919438c12ac48dcb095f64bdad148f55b',
}
const dir = process.argv.find(argument => argument.startsWith('--out-dir='))?.slice('--out-dir='.length)
const progress = (dir ?? (process.argv.includes('--site') ? '.local/site-dist' : 'dist')) + '/progress'
const out = progress + '/studies'
function read(name) {
  const path = resolve('progress/data/studies', name)
  if (realpathSync(path) !== path) throw Error('Linked study file')
  return readFileSync(path)
}
function image(path) {
  if (!path || /^\/references\/[a-z0-9-]+\.jpg$/.test(path)) return path
  const match = /^\/progress\/data\/studies\/(img\/([0-9a-f]{16})\.(?:jpg|png|webp))$/.exec(path)
  if (!match) throw Error('Unexpected study path')
  const bytes = read(match[1])
  if (!createHash('sha1').update(bytes).digest('hex').startsWith(match[2])) throw Error('Changed image')
  writeFileSync(out + '/' + match[1], bytes)
  return '/progress/studies/' + match[1]
}
// The daily board holds game renders only; tools/daily_board.py writes it.
const release = process.argv.includes('--release') || process.argv.includes('--site')
const daily = release ? '.local/release-daily' : 'progress/data/daily'
if (release || existsSync(daily + '/days.json')) {
  mkdirSync(progress + '/daily/img', { recursive: true })
  copyFileSync(daily + '/days.json', progress + '/daily/days.json')
  for (const name of readdirSync(daily + '/img')) {
    if (!/^[0-9a-f]{16}\.webp$/.test(name)) throw Error('Unexpected daily picture ' + name)
    copyFileSync(daily + '/img/' + name, progress + '/daily/img/' + name)
  }
}
mkdirSync(out + '/img', { recursive: true })
for (const [file, hash] of Object.entries(approved)) {
  const bytes = read(file)
  if (createHash('sha256').update(bytes).digest('hex') !== hash) throw Error('Review changed gallery ' + file)
  const rows = JSON.parse(bytes).map(({ id, object, photoName, box, photo, cutout, sample, stale, checked, grader, score }) =>
    ({ id, object, photoName, box, photo:image(photo), cutout:image(cutout), sample:image(sample),
      checked:stale ? null : checked ?? (grader === 'independent' ? score : null) }))
  writeFileSync(out + '/' + file, JSON.stringify(rows))
  console.log(file, rows.length)
}
