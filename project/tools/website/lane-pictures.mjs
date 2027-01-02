// Makes progress/lane/, the pictures of "How the city fits on a phone": at each stop on the lane the light street, and what a phone shows.
// node tools/website/lane-pictures.mjs DIST [FROM TO]. DIST is a finished build with its phone pack and simple street.
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import { preview } from 'vite'

const [dist = 'dist', from = 0, to = 10] = process.argv.slice(2), out = 'progress/lane'
mkdirSync(out, { recursive: true })
const server = await preview({ configFile: false, build: { outDir: dist }, preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const base = 'http://127.0.0.1:' + server.httpServer.address().port
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] })
try {
  for (let stop = +from; stop <= +to; stop++) for (const [kind, query] of [['light', '&reach=.01'], ['full', '']]) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 640 } })
    // The game opens where the last visit ended, so that is where a picture is taken.
    await page.addInitScript(z => localStorage.setItem('last-place', JSON.stringify({
      x: 0, y: .05, z, yaw: 0, pitch: .02, start: '', at: Date.now(), open: true, tries: 0, played: 0,
    })), 1 - stop * 1.5)
    await page.goto(`${base}/index.html?graphics=play&textures=low&map=off${query}`)
    await page.waitForFunction(() => document.querySelector('#startup')?.hidden, null, { timeout: 60000 })
    await page.addStyleTag({ content: 'body * { visibility: hidden !important } canvas { visibility: visible !important }' })
    await page.waitForTimeout(10000)
    const shot = (await page.screenshot()).toString('base64')
    const picture = await page.evaluate(async shot => {
      const image = await createImageBitmap(await (await fetch('data:image/png;base64,' + shot)).blob(), { resizeWidth: 720, resizeHeight: 360, resizeQuality: 'high' })
      const canvas = Object.assign(document.createElement('canvas'), { width: 720, height: 360 })
      canvas.getContext('2d').drawImage(image, 0, 0)
      return canvas.toDataURL('image/webp', .72).split(',')[1]
    }, shot)
    writeFileSync(`${out}/${stop}-${kind}.webp`, Buffer.from(picture, 'base64'))
    console.log(stop, kind)
    await page.close()
  }
} finally { await browser.close(); await server.close() }
