// Measure load time, memory and frame cost for one loading mode.
// Usage: node tools/performance/measure-load.mjs [--phone] [--tour] [--query=loading=scene] [--out=file.json]
// Build first. Runs Chrome on the built site, so numbers match the live game.
import { chromium, devices } from 'playwright'
import { preview } from 'vite'
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'

const arg = name => process.argv.find(a => a.startsWith('--' + name + '='))?.split('=').slice(1).join('=')
const phone = process.argv.includes('--phone'), tour = process.argv.includes('--tour')
const query = arg('query') ?? ''
// Street, both buildings and both roofs: x, z, height.
const stops = [
  ['alley', -.19, 4.15, 0], ['noodles', 1.6, -2.45, 0], ['steps', -.13, -5.65, 0], ['passage', 0, -13.45, 0],
  ['plumbing', -1.02, -19.47, 0], ['mei 1F', -2.2, -1.6, 2.88], ['mei 5F', -4.3, -.5, 13.76], ['mei roof', -2.2, -1.4, 30.08],
  ['wing 1F', -8.62, -8.9, 2.88], ['wing 6F', -8.2, -8.9, 16.48], ['wing roof', -8.62, -9, 32.8], ['alley again', -.19, 4.15, 0],
]

const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome', headless: !process.argv.includes('--headed'),
  args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-precise-memory-info'] })
try {
  const context = await browser.newContext(phone ? { ...devices['iPhone 14 Pro Max'], defaultBrowserType: undefined }
    : { viewport: { width: 1600, height: 900 } })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  const cdp = await context.newCDPSession(page)
  // A phone CPU is roughly a quarter of this desktop's. The graphics card is not slowed.
  if (phone) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  await cdp.send('Performance.enable')
  const system = await browser.newBrowserCDPSession()
  const gpuPid = (await system.send('SystemInfo.getProcessInfo')).processInfo.find(p => p.type === 'GPU')?.id
  function gpuMB() {
    if (!gpuPid) return null
    try {
      const text = execFileSync('powershell', ['-NoProfile', '-Command',
        "(Get-Counter '\\GPU Process Memory(pid_" + gpuPid + "_*)\\Dedicated Usage').CounterSamples | Measure-Object CookedValue -Sum | % Sum"],
        { encoding: 'utf8' })
      return Math.round(Number(text) / 2 ** 20)
    } catch { return null }
  }
  async function memory() {
    await cdp.send('HeapProfiler.collectGarbage')
    const { metrics } = await cdp.send('Performance.getMetrics')
    const heapMB = Math.round(metrics.find(m => m.name === 'JSHeapUsedSize').value / 2 ** 20)
    const info = await page.evaluate(() => {
      const s = window.kowloonStats
      const extra = window.kowloonLoading?.() ?? null
      return { geometries: s.geometries, textures: s.textures, loaded: extra }
    })
    return { heapMB, gpuMB: gpuMB(), ...info }
  }
  const started = Date.now()
  await page.goto(server.resolvedUrls.local[0] + '?stats' + (phone ? '' : '&textures=high') + (query ? '&' + query : ''), { waitUntil: 'commit' })
  await page.waitForFunction(() => window.kowloonStats, null, { timeout: 300000 })
  const wall = (Date.now() - started) / 1000
  await page.waitForTimeout(6000)
  const first = await page.evaluate(() => {
    const s = window.kowloonStats, gl = document.createElement('canvas').getContext('webgl2')
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    return { load: s.load, fps: s.fps, cpuMs: s.cpuMs, gpuMs: s.gpuMs, calls: s.calls, triangles: s.triangles, programs: s.programs,
      textureMB: s.textureMB, tier: document.querySelector('#textures').dataset.active,
      gpu: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '' }
  })
  const result = { phone, query, wallSeconds: +wall.toFixed(1),
    loadSeconds: +Object.values(first.load).reduce((a, b) => a + b, 0).toFixed(2), ...first, start: await memory(), stops: [] }
  if (tour) {
    for (const [name, x, z, y] of stops) {
      const stop = await page.evaluate(async ([x, z, y]) => {
        const scene = window.sceneEntities('scene').next().value.node
        const player = window.kowloonPlayer ??= scene.children.find(o => Math.abs(o.position.x - 6.7) < .001 && o.isGroup && !o.userData.building)
        if (!player) throw Error('Player not found')
        player.position.set(x, y, z)
        const key = (code, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }))
        const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
        let calls = 0, triangles = 0, cpuMs = 0, worst = 0, fps = 999
        const read = () => {
          const s = window.kowloonStats
          calls = Math.max(calls, s.calls); triangles = Math.max(triangles, s.triangles)
          cpuMs = Math.max(cpuMs, s.cpuMs); worst = Math.max(worst, s.worst); fps = Math.min(fps, s.fps)
        }
        // Let the crossfade and first uploads finish, then discard that sample.
        await wait(2500)
        key('KeyE', true)
        for (let i = 0; i < 9; i++) { await wait(400); if (i > 2) read() }
        key('KeyE', false)
        for (let i = 0; i < 40 && scene.userData.waitingMeshes; i++) await wait(100)
        await wait(1100)
        read()
        return { calls, triangles, cpuMs, worst, fps, y: +player.position.y.toFixed(2) }
      }, [x, z, y])
      result.stops.push({ name, ...stop, ...await memory() })
      console.log(name, JSON.stringify(result.stops.at(-1)))
    }
  }
  result.errors = errors
  console.log(JSON.stringify(result, null, 1))
  if (arg('out')) writeFileSync(arg('out'), JSON.stringify(result, null, 1))
} finally {
  await browser.close()
  await server.httpServer.close()
}
