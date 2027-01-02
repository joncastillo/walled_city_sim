// Checks that a built game starts once in retry mode. After a failed load the address carries module-retry
// and every game file loads under a fresh address. If the launcher is among them it runs twice and starts
// two games in one page, which stops the load (seen live on 2026-12-24 as "Incomplete chair upholstery").
// Usage: node tools/performance/check-retry-start.mjs [build folder]
import { chromium } from 'playwright'
import { preview } from 'vite'

const outDir = process.argv[2] ?? 'dist'
const server = await preview({ configFile: false, build: { outDir }, preview: { host: '127.0.0.1', port: 0 } })
setTimeout(() => { console.error('Retry start check timed out.'); process.exit(1) }, 300000)
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] })
let problem = ''
try {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage()
  await page.goto(server.resolvedUrls.local[0] + '?module-retry=check', { waitUntil: 'commit' })
  const steps = () => (JSON.parse(localStorage.getItem('debug-visit') || '{}').steps || []).map(step => step.step)
  // The second group of files starts only when the first group loaded without a second game beside it.
  await page.waitForFunction(() => document.querySelector('#startup a') ||
    (JSON.parse(localStorage.getItem('debug-visit') || '{}').steps || []).some(step => step.step.startsWith('loading shop goods')),
    null, { timeout: 240000, polling: 500 }).catch(() => { problem = 'the load neither failed nor reached the shop goods' })
  const seen = await page.evaluate(steps)
  const stopped = await page.evaluate(() => document.querySelector('#startup a') ? document.querySelector('#startup').textContent : '')
  const launcher = await page.evaluate(() => new URL(document.querySelector('script[type=module][src]').src).pathname)
  const copies = await page.evaluate(path => performance.getEntriesByType('resource').filter(file => new URL(file.name).pathname === path).length, launcher)
  if (stopped) problem = 'the load stopped: ' + stopped.slice(0, 120)
  else if (copies !== 1) problem = 'the launcher ' + launcher + ' loaded ' + copies + ' times'
  else if (seen.filter(step => step === 'page opened').length !== 1 || seen.filter(step => step.startsWith('loading street parts, from number 1 ')).length !== 1)
    problem = 'load steps repeat: ' + seen.join(' | ')
} finally {
  await browser.close()
  await server.httpServer.close()
}
if (problem) {
  console.error('Retry start check failed: ' + problem)
  process.exit(1)
}
console.log('Retry start check passed: one launcher and one game in retry mode.')
process.exit(0)
