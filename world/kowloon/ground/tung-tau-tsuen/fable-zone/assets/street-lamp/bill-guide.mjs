// Draws bill.webp, the handbill pasted on the street lamp: node <this file> (dev server running on port 5190, for
// the brush face). 192 by 320 pixels for a sheet 13 cm wide and 22 cm tall. THE WORDS AND THE NUMBER ARE INVENTED:
// "goods lorry, removals" and a made-up Kowloon telephone number of the period (seven digits after the 3 prefix).
// This is a flat guide: the layout, words and colours are right; the owner's PC repaints it as cheap printed paper.
import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

async function draw() {
  await document.fonts.add(await new FontFace('SignBrushEstate', 'url(/fonts/signs-brush-estate.woff2)').load())
  const W = 192, H = 320, canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H
  const c = canvas.getContext('2d')
  let seed = 409
  const r = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296
  c.fillStyle = '#d9cf9c'; c.fillRect(0, 0, W, H)
  c.textAlign = 'center'; c.textBaseline = 'middle'
  // A red rule round the sheet, the trade in four big characters read top to bottom, right to left.
  c.strokeStyle = '#a3251d'; c.lineWidth = 3; c.strokeRect(9, 9, W - 18, H - 18)
  c.fillStyle = '#a3251d'; c.font = '700 80px "SignBrushEstate", "DFKai-SB", "KaiTi", serif'
  c.fillText('\u8ca8', 142, 62); c.fillText('\u8eca', 142, 146); c.fillText('\u904b', 54, 62); c.fillText('\u8f38', 54, 146)
  c.font = '700 20px "SignBrushEstate", "DFKai-SB", "KaiTi", serif'
  c.fillStyle = '#1d1b18'; c.fillText('\u642c\u5c4b \u00b7 \u9001\u8ca8 \u00b7 \u65e5\u591c', W / 2, 212)
  c.fillStyle = '#a3251d'; c.fillRect(22, 234, W - 44, 2)
  c.fillStyle = '#1d1b18'; c.font = '700 15px sans-serif'; c.fillText('\u96fb\u8a71', W / 2, 252)
  c.font = '700 34px sans-serif'; c.fillText('3-817264', W / 2, 282)
  // Sun, rain and paste: faded bands, cockles, specks.
  for (let i = 0; i < 16; i++) { const x = r() * W, g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(90,80,56,0)'); g.addColorStop(.4 + r() * .5, 'rgba(90,80,56,.2)'); g.addColorStop(1, 'rgba(90,80,56,0)'); c.fillStyle = g; c.fillRect(x, 0, 3 + r() * 14, H) }
  for (let i = 0; i < 700; i++) { c.fillStyle = r() < .5 ? 'rgba(244,238,206,.3)' : 'rgba(70,60,40,.2)'; c.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 3) }
  return canvas.toDataURL('image/webp', .9)
}

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  await page.goto('http://127.0.0.1:5190/fonts/', { waitUntil: 'domcontentloaded' }).catch(() => {})
  const url = await page.evaluate(draw)
  writeFileSync(join(dirname(fileURLToPath(import.meta.url)), 'bill.webp'), Buffer.from(url.split(',')[1], 'base64'))
} finally { await browser.close() }
