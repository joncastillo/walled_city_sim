// Memory of the page process while the phone profile loads, and what holds it once the game has settled.
// A phone closes a page that grows too large, with no error, so this is the number to keep down.
// Usage, after a build: node tools/performance/measure-phone-memory.mjs [--query=start=acupuncture] [--out=file.json]
import { chromium, devices } from 'playwright'
import { preview } from 'vite'
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'

const arg = name => process.argv.find(a => a.startsWith('--' + name + '='))?.slice(name.length + 3)
const query = arg('query') ?? '', out = arg('out')
const MB = bytes => Math.round(bytes / 2 ** 20)
const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome', headless: true,
  args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-precise-memory-info'] })
try {
  const context = await browser.newContext({ ...devices['iPhone 14 Pro Max'], defaultBrowserType: undefined })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  const cdp = await context.newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  const system = await browser.newBrowserCDPSession()
  // Private memory of the largest page process, and the graphics memory of the browser. Windows only.
  async function sample() {
    const list = (await system.send('SystemInfo.getProcessInfo')).processInfo
    const pages = list.filter(p => p.type === 'renderer').map(p => p.id), card = list.find(p => p.type === 'GPU')?.id
    try {
      const text = execFileSync('powershell', ['-NoProfile', '-Command',
        '(Get-Process -Id ' + pages.join(',') + ' -ErrorAction SilentlyContinue | Measure-Object PrivateMemorySize64 -Maximum).Maximum; ' +
        "(Get-Counter '\\GPU Process Memory(pid_" + card + "_*)\\Dedicated Usage').CounterSamples | Measure-Object CookedValue -Sum | % Sum"], { encoding: 'utf8' })
      return text.trim().split(/\s+/).map(n => MB(Number(n)))
    } catch { return [0, 0] }
  }
  const started = Date.now(), stages = {}
  let loading = true, pagePeakMB = 0, graphicsPeakMB = 0, peakStage = ''
  const watch = (async () => {
    while (loading) {
      const [pageMB, graphicsMB] = await sample()
      const stage = await page.evaluate(() => document.querySelector('#startup span')?.textContent ?? '').catch(() => '')
      if (pageMB > pagePeakMB) { pagePeakMB = pageMB; peakStage = stage }
      graphicsPeakMB = Math.max(graphicsPeakMB, graphicsMB)
      stages[stage] = Math.max(stages[stage] ?? 0, pageMB)
      await new Promise(resolve => setTimeout(resolve, 1500))
    }
  })()
  await page.goto(server.resolvedUrls.local[0] + '?stats' + (query ? '&' + query : ''), { waitUntil: 'commit' })
  await page.waitForFunction(() => window.kowloonStats, null, { timeout: 500000 })
  const loadSeconds = +((Date.now() - started) / 1000).toFixed(1)
  await page.waitForTimeout(12000)
  loading = false
  await watch
  const [settledMB, graphicsMB] = await sample()
  const scene = await page.evaluate(() => {
    const s = window.kowloonStats
    return { tier: document.querySelector('#textures').dataset.active, calls: s.calls, triangles: s.triangles, textures: s.textures, textureMB: s.textureMB }
  })
  // What is still held after the script engine has cleared out what it can.
  for (let i = 0; i < 3; i++) { await cdp.send('HeapProfiler.collectGarbage'); await page.waitForTimeout(1500) }
  const events = []
  system.on('Tracing.dataCollected', e => events.push(...e.value))
  const traced = new Promise(resolve => system.on('Tracing.tracingComplete', resolve))
  await system.send('Tracing.start', { traceConfig: { includedCategories: ['disabled-by-default-memory-infra'], excludedCategories: ['*'], memoryDumpConfig: { triggers: [] } } })
  await system.send('Tracing.requestMemoryDump', { levelOfDetail: 'detailed' })
  await system.send('Tracing.end')
  await traced
  let held = {}, most = 0
  for (const e of events) {
    const nodes = e.ph === 'v' && e.args?.dumps?.allocators
    if (!nodes) continue
    const size = name => parseInt(nodes[name]?.attrs?.size?.value ?? '0', 16)
    const row = { arrayBuffersMB: MB(size('partition_alloc/partitions/array_buffer')), nativeMB: MB(size('malloc')),
      otherBuffersMB: MB(size('partition_alloc/partitions/buffer')), canvasesMB: MB(size('canvas')), scriptHeapMB: MB(size('v8')),
      decodedPicturesMB: MB(size('cc/image_memory')) }
    const total = Object.values(row).reduce((a, b) => a + b, 0)
    if (total > most) { most = total; held = row }
  }
  const result = { query, loadSeconds, pagePeakMB, peakStage, settledMB, graphicsPeakMB, graphicsMB, held, scene, stages, errors: errors.slice(0, 5) }
  if (out) writeFileSync(out, JSON.stringify(result, null, 1))
  console.log(JSON.stringify(result, null, 1))
} finally {
  await browser.close()
  await server.httpServer.close()
}
