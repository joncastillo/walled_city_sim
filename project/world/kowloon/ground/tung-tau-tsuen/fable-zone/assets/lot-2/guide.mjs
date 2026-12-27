// Draws board.webp and prices.webp, the name board and the price list of lot 2's noodle shop: node <this file>
// (dev server running on port 5190). Each is the drawing of the same name in ../../objects/lot-2-paint.ts, made in
// the browser with the project's brush face. THE SHOP, ITS NAME, ITS DISHES AND ITS PRICES ARE INVENTED.
// These are flat guides: the layout, words and colours are right; the owner's PC repaints them as sign-written boards.
import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

async function draw() {
  await document.fonts.add(await new FontFace('SignBrushEstate', 'url(/fonts/signs-brush-estate.woff2)').load())
  const { guides } = await import('/world/kowloon/ground/tung-tau-tsuen/fable-zone/objects/lot-2-paint.ts')
  const out = {}
  for (const [name, [w, h, paint]] of Object.entries(guides)) {
    const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h
    paint(canvas.getContext('2d'), w, h)
    out[name] = canvas.toDataURL('image/webp', .92)
  }
  return out
}

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  // Any page of the dev server will do: only the drawing module is wanted, not the game.
  await page.goto('http://127.0.0.1:5190/fonts/', { waitUntil: 'domcontentloaded' }).catch(() => {})
  const pictures = await page.evaluate(draw)
  for (const [name, url] of Object.entries(pictures)) writeFileSync(join(dirname(fileURLToPath(import.meta.url)), name + '.webp'), Buffer.from(url.split(',')[1], 'base64'))
} finally { await browser.close() }
