// Draws the flat guide pictures for the passage corner of city2 (world/kowloon/studies/shops/passage-*.ts):
// node tools-project/shop-view/passage-art.mjs. The owner's PC paints over them later.
import { writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

const out = new URL('../../world/kowloon/studies/shops/art/', import.meta.url)
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage()
const draw = async (name, w, h, paint) => {
  const url = await page.evaluate(([w, h, source]) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h }), c = canvas.getContext('2d')
    let seed = 7
    const r = () => (seed = seed * 16807 % 2147483647) / 2147483647
    new Function('c', 'w', 'h', 'r', source)(c, w, h, r)
    return canvas.toDataURL('image/webp', .92)
  }, [w, h, paint])
  writeFileSync(new URL(name + '.webp', out), Buffer.from(url.split(',')[1], 'base64'))
}

// One face of the open carton: card printed white with a blue band and red block capitals.
await draw('passage-carton', 512, 384, `
  c.fillStyle = '#cfc9b8'; c.fillRect(0, 0, w, h)
  c.fillStyle = '#2a4f92'; c.fillRect(0, 0, w, 74); c.fillRect(0, h - 58, w, 58)
  c.fillStyle = '#e6e0cc'; c.textAlign = 'center'; c.font = 'bold 40px Arial'; c.fillText('HONG KONG', w / 2, 52)
  c.fillStyle = '#b3261c'; c.font = '900 128px Arial'; c.fillText('NYLON', w / 2, 200, 470)
  c.font = '900 84px Arial'; c.fillText('FLOWERS', w / 2, 298, 470)
  for (let i = 0; i < 900; i++) { c.fillStyle = r() < .6 ? 'rgba(80,55,25,.12)' : 'rgba(255,250,230,.14)'; c.fillRect(r() * w, r() * h, 2 + r() * 12, 1 + r() * 3) }
  for (let i = 0; i < 26; i++) { const x = r() * w, y = h * (.4 + r() * .6), s = 10 + r() * 60, g = c.createRadialGradient(x, y, 0, x, y, s)
    g.addColorStop(0, 'rgba(70,45,20,.28)'); g.addColorStop(1, 'rgba(70,45,20,0)'); c.fillStyle = g; c.fillRect(x - s, y - s, 2 * s, 2 * s) }
`)

// Red paint brushed on the lit wall: ten dollars, and a second character.
await draw('passage-yuan', 384, 384, `
  c.fillStyle = '#a2271a'; c.textAlign = 'center'; c.textBaseline = 'middle'
  c.font = 'bold 150px "Noto Serif CJK HK", serif'
  c.fillText('\\u5341', 270, 90); c.fillText('\\u5143', 270, 265)
  c.fillText('\\u6536', 92, 190)
  c.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 2600; i++) c.fillRect(r() * w, r() * h, 1 + r() * 3, 2 + r() * 9)
`)

// The faded paper slip pasted beside the door.
await draw('passage-couplet', 128, 896, `
  c.fillStyle = '#b9b7ad'; c.fillRect(0, 0, w, h)
  c.fillStyle = '#1d2338'; c.textAlign = 'center'; c.textBaseline = 'middle'
  c.font = 'bold 92px "Noto Serif CJK HK", serif'
  ;['\\u51fa', '\\u5165', '\\u5e73', '\\u5b89', '\\u751f', '\\u610f', '\\u8208', '\\u9686'].forEach((t, i) => c.fillText(t, 64, 62 + i * 110))
  for (let i = 0; i < 1100; i++) { c.fillStyle = r() < .5 ? 'rgba(90,85,70,.18)' : 'rgba(215,212,200,.45)'; c.fillRect(r() * w, r() * h, 1 + r() * 7, 1 + r() * 5) }
  c.fillStyle = 'rgba(60,45,25,.28)'; c.fillRect(0, 0, 6, h); c.fillRect(0, h - 40, w, 40)
`)
await browser.close()
