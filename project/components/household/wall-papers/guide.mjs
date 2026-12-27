// Draws the flat guide pictures for the wall papers, with the game's brush font. A painted picture replaces each file
// later (docs-project/scene-workflow.md, "Choose the surface"). Run from the repository root:
//   node components/household/wall-papers/guide.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

const here = 'components/household/wall-papers/'
const font = readFileSync('public/fonts/signs-brush-estate.woff2').toString('base64')
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage()
await page.evaluate(async font => {
  const face = new FontFace('Brush', 'url(data:font/woff2;base64,' + font + ')')
  document.fonts.add(await face.load())
}, font)
const pictures = await page.evaluate(() => {
  let seed = 7
  const r = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const sheet = (w, h, paint) => {
    const s = Object.assign(document.createElement('canvas'), { width: w, height: h }), c = s.getContext('2d')
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    paint(c, w, h)
    return s.toDataURL('image/webp', .9)
  }
  // Fibres, fly specks and soft water stains.
  const age = (c, x, y, w, h, stains) => {
    for (let i = 0; i < w * h / 60; i++) {
      c.fillStyle = r() < .5 ? 'rgba(60,30,10,.10)' : 'rgba(255,240,205,.12)'
      c.fillRect(x + r() * w, y + r() * h, 1 + r() * 5, 1)
    }
    for (let i = 0; i < stains; i++) {
      const px = x + r() * w, py = y + r() * h, reach = w * (.06 + r() * .2), blot = c.createRadialGradient(px, py, 0, px, py, reach)
      blot.addColorStop(0, 'rgba(90,55,20,.10)')
      blot.addColorStop(.85, 'rgba(90,55,20,.07)')
      blot.addColorStop(1, 'rgba(90,55,20,0)')
      c.fillStyle = blot
      c.fillRect(x, y, w, h)
    }
  }

  // A square of red paper set on its corner, one gold character upright. Only the diamond is seen.
  const fuk = sheet(512, 512, c => {
    c.fillStyle = '#a92a1c'
    c.fillRect(0, 0, 512, 512)
    // The top has had the light and faded towards orange.
    const fade = c.createLinearGradient(0, 0, 0, 512)
    fade.addColorStop(0, 'rgba(232,150,100,.42)')
    fade.addColorStop(.6, 'rgba(232,150,100,0)')
    c.fillStyle = fade
    c.fillRect(0, 0, 512, 512)
    const diamond = inset => {
      c.beginPath()
      c.moveTo(256, inset)
      c.lineTo(512 - inset, 256)
      c.lineTo(256, 512 - inset)
      c.lineTo(inset, 256)
      c.closePath()
    }
    c.strokeStyle = '#d6ab52'
    c.lineWidth = 7
    diamond(30)
    c.stroke()
    c.lineWidth = 2.5
    diamond(46)
    c.stroke()
    c.font = '270px Brush, serif'
    c.fillStyle = 'rgba(40,6,0,.45)'
    c.fillText('福', 260, 269)
    c.fillStyle = '#e2b95c'
    c.fillText('福', 256, 264)
    // Gold leaf flaked off in places.
    for (let i = 0; i < 260; i++) {
      c.fillStyle = 'rgba(150,40,25,.5)'
      c.fillRect(140 + r() * 232, 140 + r() * 232, 1 + r() * 3, 1 + r() * 3)
    }
    age(c, 0, 0, 512, 512, 9)
  })

  // The card in the frame: the wish, a vase of peonies (a vase sounds like peace) and January 1989.
  const blessing = sheet(384, 520, c => {
    c.fillStyle = '#e6dbbb'
    c.fillRect(0, 0, 384, 520)
    c.fillStyle = '#9c2418'
    c.fillRect(16, 14, 352, 86)
    c.strokeStyle = '#d8b060'
    c.lineWidth = 4
    c.strokeRect(22, 20, 340, 74)
    c.fillStyle = '#eecb72'
    c.font = '68px Brush, serif'
    ;[...'合家平安'].forEach((ch, i) => c.fillText(ch, 69 + i * 82, 61))
    c.fillStyle = '#c9d3c0'
    c.fillRect(16, 108, 352, 244)
    const leaf = (x, y, a, len) => {
      c.save()
      c.translate(x, y)
      c.rotate(a)
      c.fillStyle = r() < .5 ? '#3f6440' : '#5a7d45'
      c.beginPath()
      c.ellipse(len / 2, 0, len / 2, len / 5, 0, 0, 7)
      c.fill()
      c.restore()
    }
    for (let i = 0; i < 26; i++) leaf(192 + (r() - .5) * 170, 200 + (r() - .5) * 90, r() * 7, 34 + r() * 24)
    for (const [x, y, size, tone] of [[152, 184, 46, '#c23a4e'], [236, 170, 40, '#d96a72'], [200, 225, 34, '#e8a0a0']]) {
      for (let ring = 0; ring < 4; ring++) for (let k = 0; k < 8 - ring; k++) {
        const a = k / (8 - ring) * 6.283 + ring, d = size * (.66 - ring * .17)
        c.fillStyle = tone
        c.strokeStyle = 'rgba(255,235,225,.6)'
        c.lineWidth = 1.5
        c.beginPath()
        c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, size * (.42 - ring * .06), 0, 7)
        c.fill()
        c.stroke()
      }
      c.fillStyle = '#e8b840'
      for (let k = 0; k < 14; k++) c.fillRect(x - 6 + r() * 12, y - 6 + r() * 12, 3, 3)
    }
    // Blue and white vase on a stand.
    c.fillStyle = '#e8ece8'
    c.beginPath()
    c.moveTo(172, 244)
    c.bezierCurveTo(178, 264, 144, 272, 148, 300)
    c.bezierCurveTo(152, 322, 170, 326, 170, 332)
    c.lineTo(214, 332)
    c.bezierCurveTo(214, 326, 232, 322, 236, 300)
    c.bezierCurveTo(240, 272, 206, 264, 212, 244)
    c.closePath()
    c.fill()
    c.strokeStyle = '#2c4c86'
    c.lineWidth = 3
    c.stroke()
    for (const y of [256, 320]) c.fillStyle = '#2c4c86', c.fillRect(y === 256 ? 173 : 164, y, y === 256 ? 38 : 56, 4)
    for (let k = 0; k < 5; k++) {
      c.beginPath()
      c.arc(192 + Math.cos(k * 1.257) * 14, 294 + Math.sin(k * 1.257) * 14, 8, 0, 7)
      c.stroke()
    }
    c.fillStyle = '#5a3018'
    c.fillRect(156, 334, 72, 10)
    // The month.
    c.fillStyle = '#9c2418'
    c.font = '30px Brush, serif'
    c.fillText('一九八九年　一月', 192, 376)
    c.font = 'bold 19px Georgia, serif'
    'SMTWTFS'.split('').forEach((d, i) => {
      c.fillStyle = i ? '#2a241c' : '#a0281c'
      c.fillText(d, 48 + i * 48, 406)
    })
    for (let day = 1; day <= 31; day++) {
      const col = (day - 1) % 7
      c.fillStyle = col ? '#2a241c' : '#a0281c'
      c.fillText(day, 48 + col * 48, 428 + Math.floor((day - 1) / 7) * 19)
    }
    age(c, 0, 0, 384, 520, 7)
  })

  // Three strips of pale paper lettered in red ink, side by side.
  const slips = sheet(768, 552, c => {
    ;[['貨真價實'], ['公道'], ['貨真價實', '公道']].forEach((columns, n) => {
      const x = n * 256
      c.save()
      c.beginPath()
      c.rect(x, 0, 256, 552)
      c.clip()
      c.fillStyle = ['#c6ad7c', '#bea273', '#cbb487'][n]
      c.fillRect(x, 0, 256, 552)
      columns.forEach((text, i) => {
        const chars = [...text], wide = columns.length > 1 ? 1 : 0
        const size = wide ? 104 : Math.min(150, 470 / chars.length), at = x + (wide ? 190 - i * 122 : 128)
        const step = wide ? 116 : chars.length < 3 ? 200 : 122
        chars.forEach((ch, k) => {
          const y = 276 + (k - (chars.length - 1) / 2) * step
          c.font = size + 'px Brush, serif'
          c.fillStyle = 'rgba(128,18,10,.92)'
          c.fillText(ch, at + (r() - .5) * 8, y)
          c.lineWidth = 1.6
          c.strokeStyle = 'rgba(128,18,10,.45)'
          c.strokeText(ch, at, y)
        })
      })
      // Damp has crept up from the foot.
      const damp = c.createLinearGradient(0, 400, 0, 552)
      damp.addColorStop(0, 'rgba(90,60,25,0)')
      damp.addColorStop(1, 'rgba(90,60,25,.34)')
      c.fillStyle = damp
      c.fillRect(x, 400, 256, 152)
      age(c, x, 0, 256, 552, 6)
      c.restore()
    })
  })
  return { fuk, blessing, 'ink-slips': slips }
})
for (const [name, url] of Object.entries(pictures)) writeFileSync(here + name + '.webp', Buffer.from(url.split(',')[1], 'base64'))
await browser.close()
