// Writes Mei with her idle, walk and run as one GLB file, recorded from the game's own walking code.
// node tools-project/chunks/mei.mjs URL [FILE]
// URL is a local dev server. FILE is where the model goes (.local/chunks/mei/mei.glb if left out).
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

const [origin, out = '.local/chunks/mei/mei.glb'] = process.argv.slice(2)
const url = new URL('/?preview=mei', origin)
if (!['localhost', '127.0.0.1'].includes(url.hostname)) throw Error('Use a local server')
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 240 } })
  page.on('pageerror', error => console.error('page error:', error.message))
  page.on('console', line => {
    if (line.type() === 'warning' || line.type() === 'error') console.error('page:', line.text().slice(0, 200))
  })
  await page.goto(url.href, { waitUntil: 'domcontentloaded' })
  const made = await page.evaluate(async () => (await import('/tools-project/chunks/mei-entry.ts')).record())
  await mkdir(dirname(resolve(out)), { recursive: true })
  const bytes = Buffer.from(made.file, 'base64')
  await writeFile(resolve(out), bytes)
  if (made.dropped.length) console.log('Pictures left off: ' + made.dropped.join(', '))
  console.log(out + ': ' + Math.round(bytes.length / 1e6) + ' MB, ' + made.bones + ' bones, ' + made.clips.join(', '))
} finally {
  await browser.close()
}
