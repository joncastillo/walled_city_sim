// Flat guides for the dentist Ng's jamb board and lit box: node tools-project/signs/guide-dentist-ng.mjs
// Writes the two pictures signboards.ts loads. P-H3-Image repaints them on the owner's PC, so do not run
// this again once the painted pictures are on main.
import { chromium } from 'playwright'
import { writeFile, mkdir } from 'node:fs/promises'

const dir = 'world/kowloon/studies/shops/signs-art/'
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  const pictures = await page.evaluate(async () => {
    let seed = 1
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const font = '900 100px "Noto Serif CJK TC","PMingLiU","SimSun",serif'
    await document.fonts.load(font, '吳紹明牙科')
    const sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })
    // A brush character stretched into its cell.
    const glyph = (g, ch, x, y, w, h) => {
      g.save(); g.translate(x, y); g.scale(w / 100, h / 100); g.transform(1, -.05, 0, 1, 0, 0)
      g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'
      g.fillStyle = g.strokeStyle = '#1a1814'; g.lineWidth = 2.5
      g.strokeText(ch, 0, 3); g.fillText(ch, 0, 3)
      g.restore()
    }
    const speckle = (g, W, H, n, colour, size) => {
      for (let i = 0; i < n; i++) {
        g.fillStyle = 'rgba(' + colour + ',' + (.08 + r() * .3) + ')'
        g.fillRect(r() * W, r() * H, 1 + r() * size, 1 + r() * size)
      }
    }
    const runs = (g, W, H, n, colour) => {
      for (let i = 0; i < n; i++) {
        const x = r() * W, y = r() < .7 ? 0 : r() * H * .6, long = 40 + r() ** 2 * H * .25
        const run = g.createLinearGradient(0, y, 0, y + long)
        run.addColorStop(0, 'rgba(' + colour + ',' + (.1 + r() * .28) + ')'); run.addColorStop(1, 'rgba(' + colour + ',0)')
        g.fillStyle = run; g.fillRect(x, y, 1 + r() * r() * 8, long)
      }
    }
    const rust = (g, x, y, reach, long) => {
      const spot = g.createRadialGradient(x, y, 2, x, y, reach)
      spot.addColorStop(0, 'rgba(96,44,14,.9)'); spot.addColorStop(1, 'rgba(120,60,20,0)')
      g.fillStyle = spot; g.fillRect(x - reach, y - reach, reach * 2, reach * 2)
      const run = g.createLinearGradient(0, y, 0, y + long)
      run.addColorStop(0, 'rgba(128,62,20,.6)'); run.addColorStop(1, 'rgba(128,62,20,0)')
      g.fillStyle = run; g.fillRect(x - 4, y, 8, long)
    }

    // The jamb board: 0.264 by 1.45 m of painted timber, chalky white.
    const W = 384, H = 2048
    const jamb = sheet(W, H), g = jamb.getContext('2d')
    seed = 9
    g.fillStyle = '#c3bdab'; g.fillRect(0, 0, W, H)
    for (let i = 0; i < 420; i++) {
      g.fillStyle = r() < .5 ? 'rgba(120,108,84,.09)' : 'rgba(236,232,216,.14)'
      g.fillRect(r() * W, r() * H, 1 + r() * 7, 30 + r() * 260)
    }
    ;[...'吳紹明牙科'].forEach((ch, i) => glyph(g, ch, W / 2, H * .098 + i * H * .172, W * .76, H * .128))
    // Paint lifting in flakes: bare grey wood under a pale curled lip.
    for (let k = 0; k < 46; k++) {
      const edge = k % 3 !== 0
      const x = edge ? (r() < .5 ? r() * 40 : W - r() * 40) : r() * W
      const y = k < 16 ? H - r() ** 2 * 420 : r() * H
      const size = 4 + r() ** 2 * (edge ? 34 : 14)
      g.beginPath()
      for (let j = 0; j < 9; j++) {
        const a = j / 9 * Math.PI * 2, d = size * (.4 + r() * .8)
        g[j ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d * .7, y + Math.sin(a) * d * 1.5)
      }
      g.closePath()
      g.fillStyle = r() < .5 ? '#6d6454' : '#857b66'; g.fill()
      g.strokeStyle = 'rgba(238,234,218,.75)'; g.lineWidth = 1.5; g.stroke()
    }
    // Splits along the grain.
    g.strokeStyle = 'rgba(60,50,36,.55)'
    for (let i = 0; i < 26; i++) {
      let x = r() * W, y = r() * H
      g.lineWidth = .8 + r() * 1.8; g.beginPath(); g.moveTo(x, y)
      for (let j = 0; j < 7; j++) g.lineTo(x += (r() - .5) * 9, y += 12 + r() * 30)
      g.stroke()
    }
    runs(g, W, H, 60, '86,66,36')
    for (const [x, y] of [[20, 24], [364, 24], [20, 680], [364, 680], [20, 1368], [364, 1368], [20, 2024], [364, 2024]]) rust(g, x, y, 22, 60 + r() * 170)
    // Splashed and rubbed by the lane along the foot.
    const foot = g.createLinearGradient(0, H - 520, 0, H)
    foot.addColorStop(0, 'rgba(58,44,26,0)'); foot.addColorStop(1, 'rgba(58,44,26,.62)')
    g.fillStyle = foot; g.fillRect(0, H - 520, W, 520)
    speckle(g, W, H, 4200, '44,32,18', 2.5)

    // The lit box face: 0.40 by 0.395 m of opal acrylic, read right to left.
    const bw = 800, bh = 790
    const box = sheet(bw, bh), b = box.getContext('2d')
    seed = 23
    const lit = b.createRadialGradient(bw / 2, bh * .45, 60, bw / 2, bh / 2, bw * .72)
    lit.addColorStop(0, '#eee9d6'); lit.addColorStop(.6, '#dbd3b8'); lit.addColorStop(1, '#a9986f')
    b.fillStyle = lit; b.fillRect(0, 0, bw, bh)
    ;[...'明紹吳'].forEach((ch, i) => glyph(b, ch, 140 + i * 260, 280, 228, 260))
    ;[...'科牙'].forEach((ch, i) => glyph(b, ch, 310 + i * 180, 600, 132, 144))
    runs(b, bw, bh, 70, '96,70,32')
    speckle(b, bw, bh, 3600, '64,44,20', 3)
    for (const [x, y] of [[24, 24], [776, 24], [24, 766], [776, 766]]) rust(b, x, y, 40, 50 + r() * 90)
    // Dead insects in the foot of the box.
    for (let i = 0; i < 120; i++) {
      b.fillStyle = 'rgba(46,30,12,' + (.3 + r() * .45) + ')'
      b.beginPath(); b.ellipse(r() * bw, bh - 8 - r() ** 3 * 60, 1 + r() * 6, 1 + r() * 3, r() * 3, 0, 7); b.fill()
    }
    // A crack across the upper corner.
    b.strokeStyle = 'rgba(80,60,34,.75)'; b.lineWidth = 2.5; b.beginPath(); b.moveTo(bw, 118)
    for (const [x, y] of [[742, 104], [716, 68], [668, 58], [646, 0]]) b.lineTo(x, y)
    b.stroke()
    return { 'ng-jamb': jamb.toDataURL('image/webp', .9), 'ng-box': box.toDataURL('image/webp', .9) }
  })
  for (const [name, data] of Object.entries(pictures)) {
    await writeFile(dir + name + '.webp', Buffer.from(data.split(',')[1], 'base64'))
    console.log('wrote', dir + name + '.webp')
  }
} finally { await browser.close() }
