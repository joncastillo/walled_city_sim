// Screenshot four fixed street views for each lighting candidate. Run from the repository root with the dev server up.
// Usage: node tools-project/lighting/run.mjs candidates.json   (candidate: {name, look:{...}, pool})
import { chromium } from 'playwright'
import fs from 'node:fs'
const cands = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))
const views = [['road', 'day'], ['roadEdge', 'day'], ['traffic', 'night'], ['road', 'night']]
fs.mkdirSync('.local/light', { recursive: true })
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] })
const p = await b.newPage({ viewport: { width: 1400, height: 800 } })
p.on('pageerror', e => console.log('ERR', e.message))
await p.addInitScript(() => { window.requestAnimationFrame = cb => { window.frame = cb; return 1 }; let t = 0; window.step = n => { for (let i = 0; i < n; i++) window.frame(t += 50) } })
for (const [start, time] of views) {
  await p.goto('http://127.0.0.1:5173/?story=off&time=' + time + '&start=' + start)
  await p.waitForFunction(() => window.frame !== undefined, null, { polling: 50, timeout: 90000 })
  await p.evaluate(async () => { await (await import('/materials/scans.ts')).scansReady(); window.step(30) })
  for (const c of cands) {
    await p.evaluate(async c => {
      const m = await import('/engine-project/lighting/look.ts')
      Object.assign(m.look, c.look || {})
      m.poolGain.value = c.pool ?? 1
      window.step(70)
    }, c)
    await p.screenshot({ path: '.local/light/' + c.name + '-' + start + '-' + time + '.jpg', type: 'jpeg', quality: 90 })
  }
}
await b.close()
