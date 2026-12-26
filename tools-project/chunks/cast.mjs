// Writes animated characters and a list of their GLBs. --all includes the full scene and writes placements for Unreal.
// node tools-project/chunks/cast.mjs URL [FOLDER] [TEXTURES] [--all]
// URL is a local dev server. FOLDER is where the models go (.local/chunks/world/people if left out). It takes minutes.
import { chromium } from 'playwright'
import { appendFile, mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

const args = process.argv.slice(2), all = args.includes('--all')
const [origin, out = '.local/chunks/world/people', textures = 'high'] = args.filter(arg => arg !== '--all')
const url = new URL('/', origin), seconds = 10
if (!['localhost', '127.0.0.1'].includes(url.hostname)) throw Error('Use a local server')
// Keep the painted texture canvases until glTF has written them. Normal play frees them after GPU upload.
url.search = new URLSearchParams({ time: 'night', textures, story: 'off', loading: 'full', copies: 'keep', start: 'alley' })
// The alley and the rooms along it, up to the first floors. The player starts at the alley's south end.
const box = all ? null : { min: [-9, -1, -24], max: [8, 16, 8] }, player = [-.19, 4.15]
const card = ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist']
console.log('Loading the original city scene (' + textures + ' textures).')
const browser = await chromium.launch({ channel: 'chrome', args: card })
try {
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } })
  page.on('pageerror', error => console.error('page error:', error.message))
  await page.goto(url.href, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.__scene && document.querySelector('#startup')?.checkVisibility() === false, null,
    { timeout: 1200000, polling: 1000 })
  await mkdir(resolve(out), { recursive: true })
  const progress = join(resolve(out), 'cast-progress.jsonl')
  await writeFile(progress, '')
  await page.exposeFunction('writeCastMember', async ({ data, samples, dropped, ...member }) => {
    const { file, bones } = member
    if (!/^[a-z0-9_-]+$/.test(file)) throw Error('Invalid asset name: ' + file)
    const bytes = Buffer.from(data, 'base64')
    await writeFile(join(resolve(out), file + '.glb'), bytes)
    await appendFile(progress, JSON.stringify(member) + '\n')
    console.log(file + ': ' + (bytes.length / 1e6).toFixed(1) + ' MB, ' + bones + ' bones, ' + samples + ' samples' +
      (dropped.length ? ', pictures left off: ' + dropped.join(', ') : ''))
  })
  const made = await page.evaluate(async ([box, player, seconds, all]) =>
    (await import('/tools-project/chunks/cast-entry.ts')).recordCast(window.__scene, box, player, seconds, all,
      member => window.writeCastMember(member)), [box, player, seconds, all])
  if (all) await writeFile(join(resolve(out), 'cast.json'), JSON.stringify(made))
  await writeFile(join(resolve(out), 'list.json'), JSON.stringify(made.map(({ file }) => file + '.glb')))
} finally {
  await browser.close()
}
