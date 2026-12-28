// Run against the local Vite server. The numbers describe the current builds;
// captures and the material audit must pass before interpreting a speedup as 1:1.
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'

const [base = 'http://127.0.0.1:5396', mode = 'full', ...args] = process.argv.slice(2)
const selected = args.find(arg => !arg.startsWith('--')), tier = args.find(arg => arg.startsWith('--tier='))?.slice(7) ?? 'high'
const engines = selected ? [selected] : ['webgl', 'webgpu']
if (engines.some(engine => engine !== 'webgl' && engine !== 'webgpu')) throw Error('Use webgl or webgpu as an engine.')
if (!['direct', 'full', 'streamed'].includes(mode)) throw Error('Use full, direct or streamed comparison mode.')
const streamed = mode === 'streamed'
if (tier !== 'high' && !(streamed && tier === 'mid')) throw Error('Use High, or Mid with streamed mode.')
const output = '.local/renderer-comparison/' + (streamed ? mode + '-' + tier : mode)
await mkdir(output, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--disable-frame-rate-limit'],
})
const round = value => +value.toFixed(2)
const report = {}
try {
  for (const engine of engines) {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
    const errors = new Set()
    const note = message => { if (errors.size < 20) errors.add(message.slice(0, 1000)) }
    page.on('pageerror', error => note(error.message))
    page.on('console', message => { if (message.type() === 'error') note(message.text()) })
    const downloads = new Set()
    page.on('request', request => {
      const { pathname } = new URL(request.url())
      if (pathname.startsWith('/ready/' + tier + '-')) downloads.add(pathname)
    })
    const result = report[engine] = { views: [], diagnostic: true }
    const url = new URL('/play', base)
    url.search = new URLSearchParams({
      engine, 'render-compare': mode, stats: '1', textures: tier, start: 'alley', time: 'night',
      frames: 'screen', bake: 'on', arealight: 'on',
      ...(streamed ? { ready: 'on' } : { loading: 'full', pictures: 'first' }),
    })
    const began = performance.now()
    let lastStage = ''
    const progress = setInterval(async () => {
      const stage = await page.locator('#startup span').first().textContent({ timeout: 1000 }).catch(() => null)
      if (stage && stage !== lastStage) console.log(engine + ' ' + stage)
      lastStage = stage ?? ''
    }, 10000)
    try {
      console.log('Starting ' + engine)
      await page.goto(url.href, { waitUntil: 'commit' })
      const startup = await page.waitForFunction(() => {
        const status = document.querySelector('#startup')
        if (!status) return
        if (status.dataset.rendererError || (status.querySelector('a') && !status.hidden)) return { error: status.textContent }
        if (status.hidden && window.kowloonBackend) return {
          backend: window.kowloonBackend, tier: document.querySelector('#textures').dataset.active,
          streamed: !!window.kowloonView.scene.userData.readyMade,
        }
      }, null, { timeout: 900000, polling: 500 }).then(handle => handle.jsonValue())
      if (startup.error || startup.backend?.toLowerCase() !== engine || startup.tier !== tier || startup.streamed !== streamed) {
        throw Error(startup.error || JSON.stringify(startup))
      }
      result.loadSeconds = round((performance.now() - began) / 1000)
      if (streamed) result.downloadsAtStart = downloads.size
      const views = await page.evaluate(async () => {
        const { starts } = await import('/world/kowloon/starts.ts')
        const mei = await import('/world/kowloon/buildings/mei-building/plan.ts')
        const wing = await import('/world/kowloon/buildings/kwong-wing/plan.ts')
        const at = (s, y, pitch) => ({ x: s.x, y, z: s.z, yaw: s.yaw, pitch: pitch ?? -(s.pitch ?? 0) })
        return [
          ['kwong-ming-alley', at(starts.alley, 1.6)],
          ['tung-tau-tsuen-road', at(starts.road, 1.6)],
          ['street-facade', at(starts.roadUp, 1.6)],
          ['street-shops', at(starts.dentistInside, 1.6)],
          ['mei-roof', { x: -3, y: mei.floorY(mei.top) + 1.6, z: .2, yaw: .5, pitch: -.14 }],
          ['kwong-wing-roof', { x: -4, y: wing.floorY(wing.top) + 1.6, z: -10, yaw: -.6, pitch: -.14 }],
        ]
      })
      for (const [name, view] of views) {
        console.log(engine + ' ' + name)
        const drawn = await page.evaluate(({ x, y, z, yaw, pitch }) => {
          const canvas = document.querySelector('canvas')
          const drawn = new Promise(resolve => {
            const timer = setTimeout(() => {
              canvas.removeEventListener('comparison-frame', complete)
              resolve(false)
            }, 15000)
            function complete() {
              clearTimeout(timer)
              resolve(true)
            }
            canvas.addEventListener('comparison-frame', complete, { once: true })
          })
          const { walker } = window.kowloonView.scene.userData
          walker.position.set(x, y - 1.6, z)
          walker.rotation.y = yaw
          window.__shot = camera => {
            camera.position.set(x, y, z)
            camera.rotation.set(pitch, yaw, 0, 'YXZ')
          }
          return drawn
        }, view)
        if (!drawn) {
          result.views.push({ name, error: 'No completed frames for this view.' })
          continue
        }
        await page.waitForTimeout(streamed ? 15000 : 5000)
        await page.locator('canvas').first().screenshot({ path: output + '/' + engine + '-' + name + '.png' })
        const sample = await page.evaluate(() => new Promise((resolve, reject) => {
          const canvas = document.querySelector('canvas')
          const first = performance.now(), gaps = []
          let last = first
          const capture = () => {
            const now = performance.now()
            gaps.push(now - last)
            last = now
          }
          canvas.addEventListener('comparison-frame', capture)
          setTimeout(() => {
            canvas.removeEventListener('comparison-frame', capture)
            if (gaps.length < 2) reject(Error('No completed frames in the sample.'))
            else resolve({ gaps: gaps.slice(1), size: [canvas.width, canvas.height] })
          }, 6000)
        }))
        const ordered = sample.gaps.toSorted((a, b) => a - b)
        result.views.push({
          name, size: sample.size, frames: ordered.length,
          fps: round(1000 * ordered.length / ordered.reduce((sum, gap) => sum + gap)),
          medianMs: round(ordered[Math.floor(ordered.length / 2)]),
          p99Ms: round(ordered[Math.floor((ordered.length - 1) * .99)]),
          ...(streamed && { streamedAreas: await page.evaluate(() => window.kowloonAreas.standing().length) }),
        })
      }
      result.materials = await page.evaluate(() => window.kowloonMaterialCoverage?.())
      if (streamed) result.downloadsTotal = downloads.size
    } catch (error) {
      result.error = String(error)
    } finally {
      clearInterval(progress)
      result.errors = [...errors]
      await page.close()
      const filename = selected ? 'report-' + selected + '.json' : 'report.json'
      await writeFile(output + '/' + filename, JSON.stringify(report, null, 2))
    }
  }
} finally {
  await browser.close()
}
console.log(JSON.stringify(report, null, 2))
if (Object.values(report).some(result => result.error || result.errors.length || result.views.some(view => view.error))) {
  process.exitCode = 1
}
