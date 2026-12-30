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
  // Examine the actual applied map. A face ID alone is set before the
  // portrait arrives and does not prove that the rig or fit was used.
  async function checkFace(id, rig, face = 'street-' + id) {
    const expected = { id, rig, face }
    await page.waitForFunction(({ id, rig, face }) => {
      const group = window.__scene.getObjectByName('road-' + id)
      const head = group?.getObjectByName(rig + 'Head')
      return head?.userData.face === face && head.material.map?.name === 'face-' + face
    }, expected, { timeout: 60000, polling: 250 })
    const state = await page.evaluate(({ id, rig }) => {
      const group = window.__scene.getObjectByName('road-' + id)
      const head = group.getObjectByName(rig + 'Head')
      const a = head.geometry.attributes.position
      return { name: head.material.map.name, width: head.material.map.image.width, count: a.count,
        valid: a.array?.every(Number.isFinite) && head.isSkinnedMesh && head.skeleton.bones.length > 10 }
    }, expected)
    assert.ok(state.valid, JSON.stringify(state))
    assert.equal(state.width, rig === 'boy' || id === 'front-b6' ? 1024 : 512)
    if (id === 'front-b6') assert.equal(state.count, 5932)
    console.log(state)
  }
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
    window.__scene.userData.walker.position.set(gate.x + 8.4, .006, gate.z - 3.1)
    window.__shot = camera => {
      camera.position.set(gate.x + 7.96, 1.25, gate.z - 1.06)
      camera.lookAt(gate.x + 7.4, .93, gate.z - 1.9)
    }
  })
  await page.waitForFunction(() => window.__scene.userData.waitingMeshes <= 12, null, { timeout: 30000, polling: 300 })
  await checkFace('front-b5', 'boy')
  await checkFace('front-b6', 'mum')
  // Sample the actual draw. A moving lid on a hidden mesh is not a blink.
  const blinks = await page.evaluate(async () => {
    const pair = ['front-b5', 'front-b6'].map(id => {
      const root = window.__scene.getObjectByName('road-' + id)
      let head
      root.traverse(o => { if (o.userData.face === 'street-' + id) head = o })
      const before = head.onAfterRender, slot = head.morphTargetDictionary.blink
      const row = { id, closed: 0, open: 0, frames: 0, reopened: false }
      head.onAfterRender = function (...args) {
        before.apply(this, args)
        const weight = this.morphTargetInfluences[slot]
        row.frames++
        if (weight > .5) row.closed++
        if (weight < .05) { row.open++; if (row.closed) row.reopened = true }
      }
      return { head, row, before }
    })
    const end = performance.now() + 12500
    while (performance.now() < end && pair.some(p => !p.row.reopened || p.row.open < 3)) {
      await new Promise(requestAnimationFrame)
    }
    for (const p of pair) p.head.onAfterRender = p.before
    return pair.map(p => p.row)
  })
  console.log({ blinks })
  for (const sample of blinks) assert.ok(sample.reopened && sample.open >= 3, JSON.stringify(sample))
  const companions = await page.evaluate(async () => {
    const pair = ['road-front-b5', 'road-front-b6'].map(name => {
      const resident = window.__scene.getObjectByName(name)
      const joints = {}
      resident.traverse(part => {
        if (part.isBone) joints[part.name] = part
        if (part.name.endsWith('Head')) joints.face = part.userData.face
      })
      return joints
    })
    const { head } = pair[0]
    const points = pair.map(() => head.position.clone())
    const forward = head.position.clone(), at = head.position.clone()
    const soles = pair.flatMap(bones => [bones.ankleL, bones.ankleR])
    const start = soles.map(sole => sole.getWorldPosition(at).clone())
    let best = -1, drift = 0
    const end = performance.now() + 14500
    while (performance.now() < end) {
      await new Promise(resolve => requestAnimationFrame(resolve))
      pair.forEach((bones, i) => bones.head.localToWorld(points[i].set(0, .074, -.032)))
      const together = pair.map((bones, i) => bones.head.getWorldDirection(forward).negate()
        .dot(at.copy(points[1 - i]).sub(points[i]).normalize()))
      best = Math.max(best, Math.min(...together))
      drift = Math.max(drift, ...soles.map((sole, i) => sole.getWorldPosition(at).distanceTo(start[i])))
      if (best > .93) return { together, drift, heights: points.map(p => p.y), childFace: pair[0].face }
    }
    return { best, drift }
  })
  console.log(JSON.stringify({ companions }))
  await page.screenshot({ path: '../.local/phone-crowd-companions.jpg', quality: 90, type: 'jpeg' })
  assert.ok(companions.together?.every(dot => dot > .93) && companions.heights[1] - companions.heights[0] > .18,
    JSON.stringify(companions))
  assert.equal(companions.childFace, 'street-front-b5')
  assert.ok(companions.drift < .001, JSON.stringify(companions))
  // Cross the loading boundary and make sure each job has its own prop.
  await page.evaluate(async () => {
    const { gate } = await import('/world/kowloon/ground/tung-tau-tsuen/approach/plan.ts')
    window.__scene.userData.walker.position.set(gate.x - 1.3, .005, gate.z - 3.05)
    window.__shot = camera => {
      camera.position.set(gate.x - 2.35, 1.49, gate.z - 2.3)
      camera.lookAt(gate.x - 4.6, 1.1, gate.z - 3.7)
    }
  })
  await page.waitForFunction(() => ['b11', 'b13', 'c4', 'c7'].every(
    code => window.__scene.getObjectByName('road-front-' + code)), null, { timeout: 90000, polling: 300 })
  const middle = await inspect()
  const work = await page.evaluate(async () => {
    const get = code => window.__scene.getObjectByName('road-front-' + code)
    const { holdOf } = await import('/components/characters/people/pose.ts')
    const gaps = []
    for (const code of ['b11', 'c4']) {
      const owner = get(code)
      const joints = {}
      owner.traverse(part => { if (part.isBone) joints[part.name] = part })
      for (const side of ['L', 'R']) {
        const grip = owner.getObjectByName('handle-' + side)
        const target = grip.getWorldPosition(grip.position.clone())
        gaps.push(joints['hand' + side].localToWorld(holdOf(side)).distanceTo(target))
      }
    }
    return { gaps, perch: !!get('b13').getObjectByName('perch'), tray: !!get('c7').getObjectByName('market-tray') }
  })
  assert.ok(work.perch && work.tray && work.gaps.every(d => d < .01), JSON.stringify(work))
  console.log({ work })
  await page.screenshot({ path: '../.local/phone-crowd-cart.jpg', quality: 90, type: 'jpeg' })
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
  await checkFace('front-e1', 'patient')
  const west = await inspect()
  console.log(JSON.stringify(west))
  assert.ok(west.people.includes('road-front-e1') && west.people.length >= 5)
  assert.equal(new Set(west.people).size, west.people.length)
  const visited = new Set([...east.people, ...middle.people, ...west.people])
  assert.equal(visited.size, 36, JSON.stringify([...visited]))
  await page.screenshot({ path: '../.local/phone-crowd-west.jpg', quality: 90, type: 'jpeg' })
  assert.deepEqual(faults, [])
} finally {
  await browser.close()
  await server.close()
}
