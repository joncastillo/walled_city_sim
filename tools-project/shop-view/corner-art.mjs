// Draws the flat guide for the corner store's package faces (world/kowloon/studies/shops/redsign-shelves.ts):
// node tools-project/shop-view/corner-art.mjs. An 8 x 8 grid on 1024 x 1024; the cells are counted along the
// rows. The owner's PC paints over it later.
import { writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage()
const url = await page.evaluate(async () => {
  const canvas = Object.assign(document.createElement('canvas'), { width: 1024, height: 1024 }), c = canvas.getContext('2d')
  let seed = 11
  const r = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const S = 128
  const fill = (colour, x, y, w, h) => { c.fillStyle = colour; c.fillRect(x, y, w, h) }
  const oval = (colour, x, y, a, b, turn = 0) => { c.fillStyle = colour; c.beginPath(); c.ellipse(x, y, a, b, turn, 0, 7); c.fill() }
  const word = (text, x, y, size, colour, wide = 108) => {
    c.fillStyle = colour; c.font = `bold ${size}px "Noto Serif CJK HK", serif`; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText(text, x, y, wide)
  }
  // Lines of small print that cannot be read.
  const small = (x, y, w, colour) => { for (let at = x - w / 2; at < x + w / 2; at += 4 + r() * 3) fill(colour, at, y + r(), 2 + r() * 2, 3 + r() * 2) }
  const cell = (n, paint) => { c.save(); c.translate(n % 8 * S, Math.floor(n / 8) * S); c.beginPath(); c.rect(0, 0, S, S); c.clip(); paint(); c.restore() }
  // Loose things seen through a bag: sweets, dried fruit, seeds.
  const heap = (ground, colours, a, b, count) => {
    fill(ground, 0, 0, S, S)
    for (let i = 0; i < count; i++) {
      const x = r() * S, y = r() * S, turn = r() * 3
      oval('rgba(20,10,5,.35)', x + 2, y + 3, a * (.7 + r() * .6), b, turn)
      const colour = colours[Math.floor(r() * colours.length)]
      oval(colour, x, y, a * (.7 + r() * .6), b, turn)
      oval('rgba(255,240,215,.3)', x - 2, y - 2, a * .3, b * .25, turn)
    }
  }
  // Each printed label has its own layout, so that a shelf of them does not read as one packet repeated.
  const layouts = [
    // A coloured band with the name over a picture in a roundel.
    (name, ground, band, ink, art) => {
      fill(ground, 0, 0, S, S); fill(band, 0, 14, S, 40); word(name, 64, 35, 30, ink)
      oval(ink, 64, 85, 30, 24); oval(art, 64, 85, 26, 20); for (let i = 0; i < 6; i++) oval(band, 50 + r() * 28, 75 + r() * 20, 7, 4, r() * 3)
      small(64, 114, 90, ink)
    },
    // The name set upright between two rules.
    (name, ground, band, ink, art) => {
      fill(ground, 0, 0, S, S); fill(band, 34, 0, 60, S); fill(art, 30, 0, 3, S); fill(art, 95, 0, 3, S)
      const size = Math.min(34, 104 / name.length)
      ;[...name].forEach((letter, i) => word(letter, 64, 64 + (i - (name.length - 1) / 2) * (size + 2), size, ink))
      for (let y = 20; y < 112; y += 9) { small(16, y, 18, band); small(112, y, 18, band) }
    },
    // A framed card label on a dark or bright ground.
    (name, ground, band, ink, art) => {
      fill(ground, 0, 0, S, S); fill(art, 12, 24, 104, 78); fill(band, 16, 28, 96, 70); word(name, 64, 54, 30, ink, 90)
      fill(ink, 30, 74, 68, 2); small(64, 82, 72, ink); small(64, 12, 80, art); small(64, 112, 90, art)
    },
    // A diagonal flash with the name below.
    (name, ground, band, ink, art) => {
      fill(ground, 0, 0, S, S)
      c.fillStyle = band; c.beginPath(); c.moveTo(0, 8); c.lineTo(S, 0); c.lineTo(S, 46); c.lineTo(0, 70); c.fill()
      for (let i = 0; i < 9; i++) { c.save(); c.translate(30, 34); c.rotate(i * .7); fill(art, 8, -2, 14, 4); c.restore() }
      oval(art, 30, 34, 9, 9); word(name, 64, 91, 31, ink); small(64, 114, 96, ink); small(88, 26, 56, ground)
    },
  ]
  const label = (n, layout, ...look) => cell(n, () => layouts[layout](...look))

  // Cold cream in a white jar with a thin blue line.
  cell(0, () => { fill('#dcd9cc', 0, 0, S, S); fill('#8c9aa4', 0, 34, S, 4); word('冷霜', 64, 66, 26, '#6a7480'); small(64, 92, 60, '#8c9aa4') })
  label(1, 0, '鳳尾魚', '#b98a2e', '#86281e', '#eadfbe', '#c9a850')
  label(2, 1, '煉奶', '#2f4f7c', '#e4ddc6', '#27365c', '#b9a05a')
  label(3, 2, '梅林', '#9a2f24', '#e2d8ba', '#8a2018', '#d8c48a')
  label(4, 3, '藥皂', '#d8c99c', '#8a2e24', '#4a1c14', '#e0b060')
  label(5, 0, '餅乾', '#a8855a', '#56301e', '#eee0c0', '#c9a870')
  label(6, 3, '公仔麵', '#c9a032', '#e8dcae', '#8a1c14', '#a8481c')
  label(7, 1, '陳皮', '#8a6a34', '#d8c490', '#3a2410', '#4a2c14')
  label(8, 2, '涼果', '#b49a68', '#6e2c22', '#f0e2c0', '#d8c48a')
  label(9, 2, '鞋油', '#232a38', '#c8c2b0', '#1c2430', '#8a8c90')
  label(10, 3, '洗衣粉', '#d8d8d0', '#2e5a92', '#23406a', '#e8e4d8')
  label(11, 1, '人參糖', '#a87c2c', '#722018', '#ecd890', '#d8b850')
  cell(12, () => { heap('#8a1c16', ['#a8281c', '#c23a24', '#d8a63c', '#d8c498'], 9, 6, 90); fill('#ddd0a8', 36, 50, 56, 28); word('利是', 64, 64, 22, '#9a2018') })
  label(13, 2, '萬金油', '#1e1e1c', '#d8d2bc', '#1c1a18', '#9a7a30')
  label(14, 0, '藥膏', '#d4d8c8', '#2e6a4a', '#e8e6d4', '#8ab090')
  label(15, 2, '止咳露', '#3a1e0e', '#cabc94', '#3a2010', '#8a3a24')
  label(16, 1, '蛋卷', '#c9a22e', '#9a2a1e', '#f0e0b0', '#e8d080')
  cell(17, () => { fill('#e0dac6', 0, 0, S, S); word('白花油', 64, 18, 22, '#8a2018'); fill('#a8281c', 10, 32, 48, 56); fill('#a8281c', 70, 32, 48, 56); word('花', 34, 60, 34, '#e8dcc0'); word('油', 94, 60, 34, '#e8dcc0'); small(64, 100, 100, '#8a2018'); fill('#283254', 0, 112, S, 16) })
  label(18, 3, '珍珠末', '#dcd8c6', '#c8b888', '#2c3a50', '#f0ead8')
  cell(19, () => { heap('#8c98a0', ['#2c4c74', '#3a5c86', '#c8ccc8', '#56708c'], 10, 7, 70); fill('#dcdcd2', 0, 6, S, 28); word('話梅', 64, 21, 24, '#1c3c64') })
  label(20, 2, '保濟丸', '#dcd4bc', '#9a2a1e', '#ecdfba', '#6a5a44')
  cell(21, () => { fill('#d8d4c6', 0, 0, S, S); fill('#7a8294', 0, 30, S, 2); fill('#7a8294', 0, 92, S, 2); word('紗布', 64, 62, 28, '#465068'); small(64, 108, 80, '#7a8294') })
  label(22, 0, '良友', '#d4d2c8', '#2a4a7a', '#e8e4d4', '#9aa8b8')
  label(23, 3, '雙喜', '#31517e', '#dcdace', '#e8e2cc', '#a8341f')
  label(24, 1, '火柴', '#4a4844', '#7e2c22', '#dccfa8', '#c8b078')
  cell(25, () => { fill('#e0dac4', 0, 0, S, S); oval('#c4511f', 64, 54, 46, 40); oval('#d8802a', 64, 54, 38, 32); word('新奇士', 64, 54, 28, '#f0e6cc'); word('SUNKIST', 64, 106, 20, '#24583a'); fill('#a8281c', 0, 120, S, 8) })
  cell(26, () => { fill('#d8d0bc', 0, 0, S, S); c.strokeStyle = '#9c2a20'; c.lineWidth = 11; for (let x = -S; x < S * 2; x += 24) { c.beginPath(); c.moveTo(x, S); c.lineTo(x + S, 0); c.stroke() } fill('#e4dcc4', 22, 6, 84, 30); word('蝦片', 64, 22, 24, '#9a2018') })
  cell(27, () => heap('#32170e', ['#5c2a18', '#763620', '#8a4a28', '#4a1c12'], 11, 6, 120))
  cell(28, () => heap('#2a2420', ['#5a5248', '#3c2a20', '#8a8478', '#6a4030'], 9, 7, 120))
  cell(29, () => { fill('#2e4880', 0, 0, S, S); fill('#d8d2bc', 12, 14, 104, 100); word('香脆蝦條', 64, 28, 22, '#22386a', 98); oval('#a8782c', 64, 70, 34, 30); for (let i = 0; i < 26; i++) oval(i % 2 ? '#d09a3c' : '#8a4a20', 42 + r() * 44, 52 + r() * 36, 10, 3, r() * 3); word('零食', 64, 105, 17, '#9a2018') })
  // The long header card of the hanging snacks, two cells wide.
  c.save(); c.translate(6 * S, 3 * S); c.beginPath(); c.rect(0, 0, 2 * S, S); c.clip()
  fill('#c8703c', 0, 0, 256, S); fill('#a03c4a', 0, 0, 256, 9); fill('#a03c4a', 0, 119, 256, 9)
  word('零食大王', 66, 64, 30, '#6e1a16', 112); word('香口小食', 194, 64, 30, '#6e1a16', 112); small(128, 102, 220, '#7a2a1c'); small(128, 26, 220, '#e8c890')
  c.restore()
  cell(32, () => { fill('#d8d2c2', 0, 0, S, S); fill('#a82c22', 0, 46, S, 40); word('益力多', 64, 66, 28, '#efe6d0'); small(64, 98, 100, '#a82c22') })
  cell(33, () => { fill('#d4d6d2', 0, 0, S, S); for (let i = 0; i < 16; i++) fill('#3a5a90', r() * S, r() * S, 14 + r() * 24, 7); word('白糖', 64, 66, 36, '#22386a') })
  label(34, 2, '醬油', '#241409', '#c8b88c', '#3a2210', '#8a241a')
  cell(35, () => { fill('#dcd8c4', 0, 0, S, S); oval('#9a2a1e', 64, 64, 42, 42); oval('#e0dac4', 64, 64, 31, 31); word('龍角散', 64, 64, 20, '#8a2018', 58); small(64, 116, 90, '#6a5a44') })
  cell(36, () => heap('#a8843c', ['#c23a24', '#d8a82c', '#3a7a4a', '#d8d0b0', '#8a3a1e'], 10, 8, 80))
  // The ringed metal lid of a tin.
  cell(37, () => { fill('#9c9888', 0, 0, S, S); c.strokeStyle = '#5c594e'; c.lineWidth = 4; for (const k of [20, 40, 56]) { c.beginPath(); c.arc(64, 64, k, 0, 7); c.stroke() } })
  cell(38, () => fill('#dedbd0', 0, 0, S, S))
  cell(39, () => fill('#dedbd0', 0, 0, S, S))
  // The left bay's bottles and boxes: dark red sauce, pale tonic with pink or white labels, teal and white cartons.
  const bottle = (n, glass, paper, ink, name) => cell(n, () => {
    fill(glass, 0, 0, S, S); fill(paper, 0, 52, S, 50); fill(ink, 0, 56, S, 3); fill(ink, 0, 96, S, 3); word(name, 64, 74, 22, ink); small(64, 87, 80, ink)
    fill('rgba(255,255,255,.16)', 40, 0, 7, S)
  })
  bottle(40, '#3e0e0a', '#c4b090', '#6a1810', '鼓油')
  bottle(41, '#aeb8a4', '#c4808c', '#f0e4dc', '花露水')
  bottle(42, '#b8c0b4', '#dcd8c8', '#8a3040', '米醋')
  label(43, 3, '牙膏', '#d0d4cc', '#3a7a78', '#1e4a4a', '#e8e8dc')

  // Fading, finger dirt, scuffed edges and fly specks on every face.
  for (let n = 0; n < 44; n++) cell(n, () => {
    fill('rgba(150,120,75,.07)', 0, 0, S, S)
    for (let i = 0; i < 90; i++) fill(r() < .6 ? 'rgba(45,28,12,.3)' : 'rgba(240,228,200,.3)', r() * S, r() * S, 1 + r() * 3, 1 + r() * 2)
    for (let i = 0; i < 26; i++) fill('rgba(232,224,200,.55)', r() < .5 ? r() * 3 : S - 3 - r() * 3, r() * S, 1 + r() * 3, 2 + r() * 9)
    const x = r() * S, y = S - r() * 30, g = c.createRadialGradient(x, y, 0, x, y, 30 + r() * 30)
    g.addColorStop(0, 'rgba(60,38,16,.24)'); g.addColorStop(1, 'rgba(60,38,16,0)'); fill(g, 0, 0, S, S)
  })
  await document.fonts.ready
  return canvas.toDataURL('image/webp', .92)
})
writeFileSync(new URL('../../world/kowloon/studies/shops/art/corner-goods.webp', import.meta.url), Buffer.from(url.split(',')[1], 'base64'))
await browser.close()
