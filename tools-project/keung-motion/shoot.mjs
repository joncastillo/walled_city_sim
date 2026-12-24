// Pictures and numbers of Uncle Keung on the small stage. Start the dev server first:
//   npx vite --host 127.0.0.1 --port 5190 --strictPort
// node tools-project/keung-motion/shoot.mjs OUT sheet:NAME:VIEW[+VIEW]:t1,t2,... [sheet:...] [log:SECONDS]
// Times are seconds from the start of his evening, with Mei by the counter.
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
const [out, ...jobs] = process.argv.slice(2)
const origin = process.env.ORIGIN ?? 'http://127.0.0.1:5190'
const VIEWS = {
  counter: { eye: [1.6, 1.62, .5], aim: [3.15, 1.02, 1.62], fov: 52 },
  candle: { eye: [2.45, 1.68, .55], aim: [3.14, 1.08, 1.62], fov: 44 },
  aisle: { eye: [1.45, 1.55, .72], aim: [3.6, 1.05, .6], fov: 56 },
  shelf: { eye: [1.95, 1.6, 1.15], aim: [3.25, 1.18, .5], fov: 48 },
  shelfB: { eye: [2.85, 1.55, 1.1], aim: [4.05, 1.05, .45], fov: 48 },
  front: { follow: 'body', from: [.25, .35, 1.5], fov: 55 },
  side: { follow: 'body', from: [1.3, .35, .25], fov: 55 },
  hands: { follow: 'hands', from: [.3, .25, .45], fov: 40 },
  handR: { follow: 'handR', from: [.18, .14, .22], fov: 40 },
  handL: { follow: 'handL', from: [-.18, .14, .22], fov: 40 },
  palmR: { follow: 'handR', from: [-.22, .12, .1], fov: 40 },
  head: { follow: 'head', from: [.3, .1, .75], fov: 34 },
  feet: { follow: 'feet', from: [.8, .7, .6], fov: 45 },
  top: { follow: 'body', from: [0, 1.6, .3], fov: 55 },
  chin: { eye: [3.55, 1.38, .52], aim: [3.03, 1.38, .66], fov: 38 },
  clasp: { eye: [2.0, 1.55, .95], aim: [2.95, 1.15, 1.65], fov: 48 },
  mei: { eye: [1.2, 1.55, .75], aim: [3.0, 1.2, 1.75], fov: 42 },
  high: { eye: [1.5, 2.3, 1.15], aim: [3.1, .6, 1.15], fov: 62 },
  low: { eye: [1.55, .65, 1.05], aim: [3.0, .55, 1.0], fov: 60 },
  stub: { eye: [3.45, 1.25, 1.15], aim: [3.08, .9, 1.62], fov: 40 },
  board: { eye: [2.95, 1.75, 1.05], aim: [2.97, .9, 1.62], fov: 50 },
}
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=vulkan', '--enable-features=Vulkan'] })
try {
  const page = await browser.newPage({ viewport: { width: 640, height: 640 } })
  page.on('pageerror', e => console.log('page error', e.message))
  const open = async () => {
    await page.goto(origin + '/tools-project/keung-motion/stage.html', { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => window.stage || window.stageError, null, { timeout: 180000 })
    const failed = await page.evaluate(() => window.stageError)
    if (failed) throw Error(failed)
  }
  let now = Infinity
  const visit = process.env.GIRL?.split(',').map(Number)
  const to = async t => {
    if (t < now) { await open(); now = 0 }
    const step = until => { const frames = Math.round(until * 30) - Math.round(now * 30); now = until; return page.evaluate(n => window.stage.step(n), frames) }
    // GIRL=seconds,x,z walks Mei up to him at that time.
    if (visit && now < visit[0] && t >= visit[0]) { await step(visit[0]); await page.evaluate(([x, z]) => window.stage.girl(x, z), visit.slice(1)) }
    return step(t)
  }
  for (const job of jobs) {
    const [kind, name, views, times] = job.split(':')
    if (kind === 'log') {
      await to(0)
      const rows = []
      for (let f = 1; f <= +name * 30; f++) {
        if (visit && f === Math.round(visit[0] * 30)) await page.evaluate(([x, z]) => window.stage.girl(x, z), visit.slice(1))
        rows.push(await page.evaluate(() => (window.stage.step(1), window.stage.sample())))
      }
      now = +name
      writeFileSync(out + '/log.json', JSON.stringify(rows))
      let last = ''
      for (const r of rows) if (r.doing !== last) console.log((last = r.doing), r.t.toFixed(2))
      continue
    }
    const list = views.split('+'), cells = []
    for (const t of times.split(',').map(Number)) {
      const doing = await to(t)
      for (const v of list) cells.push({ label: t.toFixed(2) + 's ' + doing + ' ' + v, url: await page.evaluate(view => window.stage.shot(view), VIEWS[v]) })
    }
    const url = await page.evaluate(async ({ cells, columns }) => {
      const size = 480, sheet = document.createElement('canvas')
      sheet.width = columns * size; sheet.height = Math.ceil(cells.length / columns) * size
      const c = sheet.getContext('2d')
      for (const [i, cell] of cells.entries()) {
        const image = new Image(); image.src = cell.url; await image.decode()
        const x = i % columns * size, y = Math.floor(i / columns) * size
        c.drawImage(image, x, y, size, size)
        c.fillStyle = '#000a'; c.fillRect(x, y, size, 22); c.fillStyle = '#fff'; c.font = '14px sans-serif'; c.fillText(cell.label, x + 6, y + 15)
      }
      return sheet.toDataURL('image/jpeg', .9)
    }, { cells, columns: list.length > 1 ? list.length * 2 : 4 })
    writeFileSync(out + '/' + name + '.jpg', Buffer.from(url.split(',')[1], 'base64'))
    console.log(out + '/' + name + '.jpg')
  }
} finally { await browser.close() }
