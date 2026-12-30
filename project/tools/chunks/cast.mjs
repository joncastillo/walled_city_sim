// Writes animated characters and a list of their GLBs. --all includes the full scene and writes placements for Unreal.
// node tools/chunks/cast.mjs URL [FOLDER] [TEXTURES] [--all] [--resume]
// URL is a local dev server. FOLDER is where the models go (.local/chunks/world/people if left out). It takes minutes.
import { chromium } from 'playwright'
import { access, appendFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

const args = process.argv.slice(2), all = args.includes('--all'), resume = args.includes('--resume')
const [origin, out = '.local/chunks/world/people', textures = 'high'] = args.filter(arg => !['--all', '--resume'].includes(arg))
if (resume && !all) throw Error('--resume requires --all')
const progress = join(resolve(out), 'cast-progress.jsonl')
const previous = new Map()
let previousMotion = false
const assetName = /^[a-z0-9_-]+$/
if (resume) for (const line of (await readFile(progress, 'utf8')).split('\n')) {
  if (!line.trim()) continue
  const { moving, samples, dropped, ...entry } = JSON.parse(line)
  if (!assetName.test(entry.file)) throw Error('Invalid asset name in the saved cast: ' + entry.file)
  // Early exports could contain a full set of keys with no actual movement.
  if (typeof moving !== 'boolean' || !samples) continue
  if (await access(join(resolve(out), entry.file + '.glb')).then(() => true, () => false)) {
    previous.set(entry.file, entry)
    previousMotion ||= moving
  }
}
const url = new URL('/', origin), seconds = 10
if (!['localhost', '127.0.0.1'].includes(url.hostname)) throw Error('Use a local server')
// Keep the painted texture canvases until glTF has written them. Normal play frees them after GPU upload.
url.search = new URLSearchParams({
  graphics: 'play', engine: 'webgl', time: 'night', textures, story: 'off', pictures: 'first',
  loading: 'full', copies: 'keep', start: 'alley', castCapture: '1', ready: 'off',
})
// The alley and the rooms along it, up to the first floors. The player starts at the alley's south end.
const box = all ? null : { min: [-9, -1, -24], max: [8, 16, 8] }, player = [-.19, 4.15]
const card = ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist']
console.log('Loading the original city scene (' + textures + ' textures).')
const browser = await chromium.launch({ channel: 'chrome', args: card })
try {
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } })
  page.on('pageerror', error => console.error('page error:', error.stack ?? error.message))
  await page.goto(url.href, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.__scene && window.__stepCast &&
    document.querySelector('#startup')?.checkVisibility() === false, null, { timeout: 1200000, polling: 1000 })
  await mkdir(resolve(out), { recursive: true })
  if (!resume) await writeFile(progress, '')
  await page.exposeFunction('writeCastMember', async ({ data, samples, moving, dropped, ...member }) => {
    const { file, bones } = member
    if (!assetName.test(file)) throw Error('Invalid asset name: ' + file)
    const bytes = Buffer.from(data, 'base64')
    await writeFile(join(resolve(out), file + '.glb'), bytes)
    await appendFile(progress, JSON.stringify({ ...member, dropped, samples, moving }) + '\n')
    console.log(file + ': ' + (bytes.length / 1e6).toFixed(1) + ' MB, ' + bones + ' bones, ' + samples + ' samples' +
      (moving ? ', moving' : ', still') +
      (dropped.length ? ', pictures left off: ' + dropped.join(', ') : ''))
  })
  const made = await page.evaluate(async ([box, player, seconds, all, completed, previousMotion]) =>
    (await import('/tools/chunks/cast-entry.ts')).recordCast(window.__scene, box, player, seconds, all,
      member => window.writeCastMember(member), window.__stepCast, completed, previousMotion),
    [box, player, seconds, all, [...previous.keys()], previousMotion])
  if (made.failed.length) {
    for (const { file, error } of made.failed) console.error(file + ': ' + error)
    throw Error('Incomplete cast. Check the failed characters before importing.')
  }
  const files = [...previous.values(), ...made.files]
  if (all) await writeFile(join(resolve(out), 'cast.json'), JSON.stringify(files))
  await writeFile(join(resolve(out), 'list.json'), JSON.stringify(files.map(({ file }) => file + '.glb')))
} finally {
  await browser.close()
}
