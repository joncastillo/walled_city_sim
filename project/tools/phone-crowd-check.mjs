import assert from 'node:assert/strict'
import { createReadStream, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium, devices } from 'playwright'
import { createServer } from 'vite'

const pack = resolve(process.argv[2] ?? 'dist/ready')
assert.ok(existsSync(resolve(pack, 'phone.json')), 'Supply the directory containing the phone scenery pack')
const server = await createServer({
  cacheDir: '.local/tmp/vite',
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
  logLevel: 'error',
  plugins: [{
    name: 'local-phone-pack',
    configureServer(app) {
      app.middlewares.use('/ready', (req, res, next) => {
        const name = new URL(req.url, 'http://local').pathname.slice(1)
        if (!/^(phone\.json|(?:[a-f0-9]{16}|simple[-\w]*)\.(?:bin|json))$/.test(name)) return next()
        const file = resolve(pack, name)
        if (!existsSync(file)) return next()
        res.setHeader('Content-Type', name.endsWith('.json') ? 'application/json' : 'application/octet-stream')
        createReadStream(file).pipe(res)
      })
    }
  }]
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] })
try {
  const { defaultBrowserType, ...phone } = devices['iPhone 14 Pro Max']
  const page = await browser.newPage(phone)
  const origin = server.resolvedUrls.local[0]
  const faults = []
  page.on('pageerror', error => faults.push(error.message))
  page.on('console', msg => {
    if (msg.type() === 'error' && /could not be built|load failed|Lost WebGL/.test(msg.text())) faults.push(msg.text())
  })
  await page.route('**/*', route => route.request().url().startsWith(origin) ? route.continue() : route.abort())
  await page.addInitScript(() => {
    localStorage.setItem('tongue', 'off')
    localStorage.setItem('subtitles', 'off')
  })
  await page.goto(origin + '?start=roadEdge&ready=on&engine=webgl&textures=low&stats', { waitUntil: 'commit', timeout: 120000 })
  await page.waitForFunction(() => window.__scene?.userData?.readyMade && document.querySelector('#startup')?.hidden,
    null, { timeout: 240000, polling: 500 })
  await page.waitForFunction(() => document.querySelector('canvas') &&
    window.__scene.getObjectByName('road-front-a1'), null, { timeout: 60000, polling: 500 })
  const inspect = () => page.evaluate(() => {
    const people = [], rigs = [], groups = [], scene = window.__scene
    scene.traverse(part => {
      if (part.name.startsWith('phone-crowd-')) {
        groups.push([part.name, window.kowloonAreas.sizes[part.name]])
        for (const one of part.children) {
          people.push(one.name)
          one.traverse(m => { if (m.isSkinnedMesh) rigs.push(m.name) })
        }
      }
    })
    return { people, rigs: rigs.length, groups, ready: scene.userData.readyMade, at: scene.userData.walker.position.toArray(),
      pending: scene.userData.waitingMeshes }
  })
  const east = await inspect()
  console.log(JSON.stringify(east))
  assert.ok(east.ready && east.people.length >= 5 && east.rigs >= east.people.length)
  assert.equal(new Set(east.people).size, east.people.length)
  assert.ok(east.groups.every(([, size]) => size > 0 && size < 20))
  await page.addStyleTag({ content: 'body>pre{display:none!important}' })
  await page.evaluate(async () => {
    const { gate } = await import('/world/kowloon/ground/tung-tau-tsuen/approach/plan.ts')
    window.__shot = camera => {
      camera.position.set(gate.x + 16.75, 1.5, gate.z - 2.7)
      camera.lookAt(gate.x + 9.2, 1.06, gate.z - 1.25)
    }
  })
  await page.waitForTimeout(1500)
  await page.screenshot({ path: '../.local/phone-crowd-east.jpg', quality: 90, type: 'jpeg' })
  await page.evaluate(async () => {
    const { gate } = await import('/world/kowloon/ground/tung-tau-tsuen/approach/plan.ts')
    window.__scene.userData.walker.position.set(gate.x - 14.5, .006, gate.z - 2.8)
    window.__shot = camera => {
      camera.position.set(gate.x - 16.55, 1.5, gate.z - 2.75)
      camera.lookAt(gate.x - 9.8, .98, gate.z - 1.1)
    }
  })
  try {
    await page.waitForFunction(() => window.__scene.getObjectByName('road-front-e1'), null, { timeout: 90000, polling: 500 })
  } catch (error) {
    console.error(JSON.stringify(await inspect()), faults)
    throw error
  }
  await page.waitForTimeout(1500)
  const west = await inspect()
  console.log(JSON.stringify(west))
  assert.ok(west.people.includes('road-front-e1') && west.people.length >= 5)
  assert.equal(new Set(west.people).size, west.people.length)
  await page.screenshot({ path: '../.local/phone-crowd-west.jpg', quality: 90, type: 'jpeg' })
  assert.deepEqual(faults, [])
} finally {
  await browser.close()
  await server.close()
}
