// Draws the flat guides of the lorry's three lettered pictures. They are texture requests: the owner's PC paints
// over them, so do not run this after the painted files are in. From the project root:
//   node components/vehicles/red-lorry/guide.mjs
import { chromium } from 'playwright'
import { readFileSync, writeFileSync } from 'node:fs'

const font = readFileSync('public/fonts/signs-brush-estate.woff2').toString('base64')
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage()
const pictures = await page.evaluate(async font => {
  const face = new FontFace('Brush', 'url(data:font/woff2;base64,' + font + ')')
  document.fonts.add(await face.load())
  const serif = '"Brush","Noto Serif CJK TC",serif'
  let seed = 58
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const canvas = (w, h, draw) => {
    const el = document.createElement('canvas')
    el.width = w; el.height = h
    const c = el.getContext('2d')
    c.textAlign = 'center'; c.textBaseline = 'middle'
    draw(c, w, h)
    return el.toDataURL('image/webp', .9)
  }
  const wear = (c, w, h, colour, count) => {
    for (let i = 0; i < count; i++) {
      c.fillStyle = colour
      c.fillRect(r() * w, r() * h, 1 + r() * r() * 7, 1 + r() * 2.5)
    }
  }
  const run = (c, x, y, long, wide, rgb, a) => {
    const g = c.createLinearGradient(0, y, 0, y + long)
    g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)')
    c.fillStyle = g
    c.fillRect(x, y, wide, long)
  }
  return {
    // 3.99 m by 1.91 m: the whole side of the box, ribs and all.
    'box-side': canvas(2048, 980, (c, w, h) => {
      const sun = c.createLinearGradient(0, 0, 0, h)
      sun.addColorStop(0, '#cdc9b9'); sun.addColorStop(.35, '#c0bba7'); sun.addColorStop(1, '#aca690')
      c.fillStyle = sun; c.fillRect(0, 0, w, h)
      c.fillStyle = '#8e231a'
      c.font = '900 320px ' + serif
      c.fillText('\u904b\u6cf0\u8ca8\u904b', w / 2, h * .37)
      c.font = 'bold 104px Arial'
      c.fillText('WAN TAI GOODS TRANSPORT', w / 2, h * .66)
      c.font = 'bold 82px Arial'
      c.fillText('TEL 3-829164', w / 2, h * .79)
      wear(c, w, h, 'rgba(192,187,167,.55)', 5200)
      for (let i = 0; i < 90; i++) run(c, r() * w, 40 + r() * 30, 60 + r() * r() * 420, 2 + r() * 5, '92,70,44', .34)
      for (let i = 0; i < 40; i++) run(c, 60 + i * 50 + r() * 8, h - 70, -(20 + r() * 60), 3, '120,66,30', .4)
      run(c, 0, h, -250, w, '92,76,52', .62)
      for (let i = 0; i < 2400; i++) {
        c.fillStyle = r() < .7 ? 'rgba(80,66,44,.4)' : 'rgba(170,156,126,.4)'
        c.beginPath(); c.arc(r() * w, h - r() * r() * 220, .6 + r() * r() * 4, 0, 7); c.fill()
      }
      for (let i = 0; i < 70; i++) {
        const x = r() * w, y = r() < .6 ? h - 40 - r() * 60 : 40 + r() * 40, s = 1.5 + r() * r() * 9
        c.fillStyle = 'rgba(178,160,126,.8)'; c.beginPath(); c.ellipse(x, y, s * 1.7, s * 1.2, r(), 0, 7); c.fill()
        c.fillStyle = '#6e3b1c'; c.beginPath(); c.ellipse(x, y, s, s * .7, r(), 0, 7); c.fill()
      }
    }),
    // 1.24 m by 0.32 m: the board over the cab.
    'headboard': canvas(1024, 264, (c, w, h) => {
      c.fillStyle = '#9c261c'; c.fillRect(0, 0, w, h)
      c.strokeStyle = '#e6dfc9'; c.lineWidth = 8; c.strokeRect(18, 18, w - 36, h - 36)
      c.fillStyle = '#ece6d3'
      c.font = '700 200px ' + serif
      c.fillText('\u904b', w * .29, h * .53); c.fillText('\u6cf0', w * .71, h * .53)
      wear(c, w, h, 'rgba(156,38,28,.6)', 2600)
      for (let i = 0; i < 50; i++) run(c, r() * w, r() * 40, 30 + r() * 170, 2 + r() * 5, '66,44,26', .34)
    }),
    // 0.76 m by 0.28 m: white lettering on black. The game uses it as the shape of the paint on the door.
    'door-lettering': canvas(760, 280, (c, w, h) => {
      c.fillStyle = '#000'; c.fillRect(0, 0, w, h)
      c.fillStyle = '#fff'
      c.font = '900 124px ' + serif
      c.fillText('\u904b\u6cf0\u8ca8\u904b', w / 2, h * .31)
      c.font = 'bold 46px Arial'
      c.fillText('G.V.W. 5.5t', w / 2, h * .66); c.fillText('WAN TAI  3-829164', w / 2, h * .88)
      wear(c, w, h, 'rgba(0,0,0,.7)', 900)
    }),
  }
}, font)
for (const [name, url] of Object.entries(pictures))
  writeFileSync('components/vehicles/red-lorry/art/' + name + '.webp', Buffer.from(url.split(',')[1], 'base64'))
await browser.close()
