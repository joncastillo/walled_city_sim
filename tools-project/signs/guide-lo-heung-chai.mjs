// Flat guide for the lit Hang Heung Chai box in the lane: node tools-project/signs/guide-lo-heung-chai.mjs
// Writes the picture lane-studies.ts loads. P-H3-Image repaints it on the owner's PC, so do not run this
// again once the painted picture is on main.
import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'

const target = 'world/kowloon/ground/kwong-ming/art/lo-heung-chai.webp'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  const data = await page.evaluate(async () => {
    // The panel is 0.428 by 1.008 m.
    const W = 680, H = 1600
    const c = document.createElement('canvas')
    c.width = W; c.height = H
    const g = c.getContext('2d')
    let seed = 211
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const font = size => '900 ' + size + 'px "Noto Serif CJK TC","PMingLiU","SimSun",serif'
    await document.fonts.load(font(100), '杏香齋')

    // Yellowed acrylic lit from two tubes behind: bright down the middle, amber and dim at the edges.
    g.fillStyle = '#d98d34'; g.fillRect(0, 0, W, H)
    for (const [x, a] of [[W * .3, .85], [W * .68, .7]]) {
      const tube = g.createLinearGradient(x - 190, 0, x + 190, 0)
      tube.addColorStop(0, 'rgba(255,214,130,0)'); tube.addColorStop(.5, 'rgba(255,226,152,' + a + ')'); tube.addColorStop(1, 'rgba(255,214,130,0)')
      g.fillStyle = tube; g.fillRect(x - 190, 40, 380, H - 80)
    }
    for (const [y0, y1] of [[0, 230], [H, H - 300]]) {
      const end = g.createLinearGradient(0, y0, 0, y1)
      end.addColorStop(0, 'rgba(70,26,4,.82)'); end.addColorStop(1, 'rgba(70,26,4,0)')
      g.fillStyle = end; g.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0))
    }

    // Red lettering cut from film: each character sits a little out of true.
    const word = (text, x, y, size, step, tall = 1) => [...text].forEach((ch, i) => {
      g.save()
      g.translate(x + (r() - .5) * size * .03, y + i * step + (r() - .5) * size * .03)
      g.rotate((r() - .5) * .025); g.scale(1, tall)
      g.font = font(size); g.textAlign = 'center'; g.textBaseline = 'middle'
      g.lineJoin = 'round'; g.lineWidth = size * .035
      g.strokeStyle = 'rgba(246,206,120,.9)'; g.lineWidth = size * .09; g.strokeText(ch, 0, 0)
      g.strokeStyle = g.fillStyle = '#98120a'; g.lineWidth = size * .022
      g.strokeText(ch, 0, 0); g.fillText(ch, 0, 0)
      g.restore()
    })
    word('杏香齋士多', 190, 178, 252, 304, 1.1)
    word('香煙汽水啤酒麻雀租賃', 432, 112, 112, 150)
    word('路牌', 576, 1098, 138, 204, 1.08)
    g.fillStyle = '#98120a'; g.fillRect(352, 70, 7, 1460)

    // Chips in the film show the lit sheet through.
    for (let i = 0; i < 520; i++) {
      const x = r() * W, y = r() * H, p = g.getImageData(x, y, 1, 1).data
      if (p[0] > 175 || p[1] > 60) continue
      g.fillStyle = r() < .5 ? 'rgba(236,166,70,.85)' : 'rgba(250,200,110,.6)'
      g.beginPath(); g.ellipse(x, y, 1 + r() * r() * 7, 1 + r() * r() * 4, r() * 3, 0, 7); g.fill()
    }
    // Grime washed down from the top edge in thin runs.
    for (let i = 0; i < 90; i++) {
      const x = r() * W, y = r() < .7 ? 0 : r() * H * .5, long = 80 + r() ** 2 * 800
      const run = g.createLinearGradient(0, y, 0, y + long)
      run.addColorStop(0, 'rgba(56,30,10,' + (.12 + r() * .3) + ')'); run.addColorStop(1, 'rgba(56,30,10,0)')
      g.fillStyle = run; g.fillRect(x, y, 1 + r() * r() * 9, long)
    }
    // Soot and nicotine speckle, thickest near the edges.
    for (let i = 0; i < 9000; i++) {
      const edge = i % 3 === 0
      const x = edge ? (r() < .5 ? r() ** 3 * 70 : W - r() ** 3 * 70) : r() * W, y = r() * H
      g.fillStyle = 'rgba(60,28,8,' + (.08 + r() * .3) + ')'
      g.fillRect(x, y, 1 + r() * 2.5, 1 + r() * 2.5)
    }
    // Dead insects and dirt lie in the foot of the box.
    for (let i = 0; i < 260; i++) {
      const y = H - 8 - r() ** 3 * 110
      g.fillStyle = 'rgba(34,14,4,' + (.35 + r() * .5) + ')'
      g.beginPath(); g.ellipse(r() * W, y, 1 + r() * 7, 1 + r() * 3.5, r() * 3, 0, 7); g.fill()
    }
    // A crack from the lower corner, mended with brown tape.
    g.strokeStyle = 'rgba(70,34,10,.8)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(W, 1330)
    for (const [x, y] of [[622, 1362], [590, 1356], [548, 1412], [505, 1430], [480, 1492], [452, 1600]]) g.lineTo(x, y)
    g.stroke()
    g.save(); g.translate(540, 1415); g.rotate(.72)
    g.fillStyle = 'rgba(128,82,36,.62)'; g.fillRect(-92, -24, 184, 48)
    g.fillStyle = 'rgba(255,224,160,.2)'; g.fillRect(-92, -24, 184, 6)
    g.restore()
    return c.toDataURL('image/webp', .9)
  })
  await writeFile(target, Buffer.from(data.split(',')[1], 'base64'))
  console.log('wrote', target)
} finally { await browser.close() }
