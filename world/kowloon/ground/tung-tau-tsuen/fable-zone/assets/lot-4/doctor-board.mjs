// Draws the flat guide for lot 4's doctor's board: node doctor-board.mjs  (the dev server must be running on 5190,
// for the brush font). Writes doctor-board.webp beside this file, 384 by 2048 for a board 0.95 m by 5 m.
// The guide gives the layout, words and colours; the owner's PC paints the finished enamel board over it.
// The doctor (Cheng Tak Ming, physician and children's doctor, third floor) is invented.
import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  await page.goto('http://127.0.0.1:5190/fonts/signs-brush-OFL.txt')
  const data = await page.evaluate(async () => {
    document.fonts.add(await new FontFace('SignBrushEstate', 'url(/fonts/signs-brush-estate.woff2)').load())
    const FONT = '"SignBrushEstate", "DFKai-SB", "KaiTi", serif'
    const surface = document.createElement('canvas'); surface.width = 384; surface.height = 2048
    const c = surface.getContext('2d')
    c.scale(2, 2); c.textAlign = 'center'; c.textBaseline = 'middle'
    // White enamel with a red line round it.
    c.fillStyle = '#e9e6dc'; c.fillRect(0, 0, 192, 1024)
    c.strokeStyle = '#a3201a'; c.lineWidth = 5; c.strokeRect(7, 7, 178, 1010)
    // Western medicine (white on red discs), the name in black, "doctor" in red.
    ;[...'\u897f\u91ab\u912d\u5fb7\u660e\u91ab\u5e2b'].forEach((ch, i) => {
      const y = 78 + i * 118
      if (i < 2) { c.fillStyle = '#a3201a'; c.beginPath(); c.arc(96, y, 60, 0, 6.3); c.fill(); c.fillStyle = '#f2efe4' } else c.fillStyle = i > 4 ? '#a3201a' : '#17120e'
      c.font = '700 ' + (i < 2 ? 88 : 116) + 'px ' + FONT; c.fillText(ch, 96, y)
    })
    // At the foot: internal and children's medicine; please come up to the third floor.
    c.fillStyle = '#17120e'; c.font = '700 40px ' + FONT
    ;[...'\u5167\u5152\u79d1'].forEach((ch, i) => c.fillText(ch, 136, 888 + i * 42))
    ;[...'\u8acb\u4e0a\u4e09\u6a13'].forEach((ch, i) => c.fillText(ch, 56, 868 + i * 40))
    return surface.toDataURL('image/webp', .92)
  })
  writeFileSync(new URL('doctor-board.webp', import.meta.url), Buffer.from(data.split(',')[1], 'base64'))
  console.log('doctor-board.webp written')
} finally { await browser.close() }
