// Writes board.webp, the flat guide for lot 9's two enamelled boards over the shop front: node <this file>
// (dev server running on port 5190). It opens the single-object preview, waits for the brush face, and saves the top
// strip of the lot's sign sheet exactly as the code paints it (../../objects/lot-9-paint.ts, signs): 1024 by 228
// pixels, the drinks board (640 wide, 1.74 m by 0.62 m in the world) and the shop-name board (384 wide, 1.04 m).
// The guide has the right shape, layout, words and colours; the owner's PC repaints it as printed enamel.
// The shop name (Cheung Hing Store, read right to left) is invented.
import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
try {
  const page = await browser.newPage()
  await page.goto('http://127.0.0.1:5190/?preview=fable&textures=high&object=lot-9&view=front&boardguide=1', { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.fableReady === true, null, { timeout: 120000 })
  const data = await page.evaluate(async () => {
    await document.fonts.load('700 40px "SignBrushEstate"', '\u8208')
    await new Promise(done => setTimeout(done, 2500))
    const three = await import(performance.getEntriesByType('resource').map(e => e.name).find(n => /deps\/three\.js/.test(n)))
    // Find the scene through the next frame's matrix update, then the lot's sign sheet in it.
    const old = three.Object3D.prototype.updateMatrixWorld
    let scene
    three.Object3D.prototype.updateMatrixWorld = function (force) { if (this.isScene) scene = this; return old.call(this, force) }
    for (let i = 0; i < 40 && !scene; i++) await new Promise(done => setTimeout(done, 250))
    three.Object3D.prototype.updateMatrixWorld = old
    let sheet
    scene.traverse(o => { if (o.material?.name === 'lot9-signs') sheet = o.material.map.image })
    const strip = document.createElement('canvas'); strip.width = 1024; strip.height = 228
    strip.getContext('2d').drawImage(sheet, 0, 0, sheet.width, sheet.height * 228 / 1024, 0, 0, 1024, 228)
    return strip.toDataURL('image/webp', .95)
  })
  writeFileSync(join(here, 'board.webp'), Buffer.from(data.split(',')[1], 'base64'))
  console.log('board.webp written')
} finally { await browser.close() }
