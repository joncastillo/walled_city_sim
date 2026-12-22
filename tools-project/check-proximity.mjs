// CHROMIUM_PATH=/usr/bin/chromium node tools-project/check-proximity.mjs
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({
  plugins: [{
    name: 'proximity-fixture',
    resolveId(id) { if (id === '/test-three.js') return id },
    load(id) { if (id === '/test-three.js') return "export * from 'three'" },
  }],
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, logLevel: 'error' })
let browser
try {
  await server.listen()
  browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: 'chrome' })
  const page = await browser.newPage()
  // Use the real tray and dialogue controls with a small deterministic scene.
  const html = readFileSync('index.html', 'utf8').split('<script type="module">')[0]
  await page.route('**/test-proximity', route => route.fulfill({ contentType: 'text/html', body: html }))
  await page.goto(server.resolvedUrls.local[0] + 'test-proximity')
  await page.evaluate(async () => {
    localStorage.setItem('tongue', 'off')
    localStorage.setItem('subtitles', 'on')
    const { discovery } = await import('/apps-project/discovery.ts')
    const { batch } = await import('/engine/objects.ts')
    const T = await import('/test-three.js')
    const { tag } = await import('/engine/tag.ts')
    const { describe } = await import('/engine/entities.ts')
    const { settle } = await import('/world/kowloon/shops/shared/settle.ts')
    const { packBatchPositions } = await import('/engine/release-geometry.ts')
    const scene = new T.Scene(), room = new T.Group(), mei = new T.Group()
    const camera = new T.PerspectiveCamera(65, 1, .02, 100)
    scene.add(mei, room)
    describe(room, 'scene', 'Room', ['study-5'])
    const material = new T.MeshBasicMaterial()
    function prop(x) {
      const mesh = new T.Mesh(new T.BoxGeometry(.4, .4, .4), material)
      mesh.position.set(x, 1.2, -1.6)
      room.add(mesh)
      return mesh
    }
    tag(prop(-5), 'shop-barber-chair')
    tag(prop(-2.5), 'shop-scissors')
    tag(prop(0), 'shop-noodle-roller')
    describe(prop(5), 'object', 'Meter', ['study-7'])
    settle(room)
    batch(room)
    const merged = room.children[0]
    packBatchPositions(merged)
    if (merged.scale.x === 1) throw Error('Test did not pack the batch')
    const wall = new T.Mesh(new T.BoxGeometry(1, 3, .05), material)
    scene.add(wall)
    wall.position.set(-5, 1, -.8)
    scene.updateMatrixWorld(true)
    const game = discovery(scene, camera, mei)
    const tray = document.querySelector('#photo-tray'), thought = document.querySelector('#thought')
    function check(x, z, photo, speech = false, cameraX = x) {
      mei.position.set(x, 0, z)
      camera.position.set(cameraX, 1.2, z)
      camera.lookAt(x, 1.2, Math.min(z - .1, -1.6))
      game.update(.4)
      const actual = [...tray.querySelectorAll('img')].map(img => img.getAttribute('src'))
      if (tray.hidden !== !photo || actual.length !== Number(!!photo) ||
          (photo && actual[0] !== '/references/thumb-' + photo + '.webp') || thought.hidden === speech)
        throw Error(JSON.stringify({x, z, photo, speech, actual, words: !thought.hidden && thought.textContent}))
    }
    check(-5, 3)
    check(-5, 0) // A wall between Mei and the chair.
    check(-5, 0, undefined, false, -3) // Camera peeks around the corner.
    wall.visible = false
    room.visible = false
    check(-5, 0)
    room.visible = true
    check(-5, 0, 'study-9', true)
    const ray = new T.Raycaster()
    ray.setFromCamera(new T.Vector2(), camera)
    if (game.seen(ray) !== 'shop-barber-chair') throw Error('Lost the chair during packing')
    tray.querySelector('button').click()
    if (!game.open || !thought.hidden) throw Error('Photo failed to interrupt narration')
    document.querySelector('dialog#photo-view').close()
    check(-5, 3)
    if (game.seen(ray)) throw Error('Remote inspection')
    game.update(10)
    check(-5, 0, 'study-9')
    check(-2.5, 0, 'study-9', true)
    check(-2.5, 3)
    check(0, 0, 'study-8')
    check(5, 0, 'study-7')
    check(5, -3) // Behind the camera.
    check(5, 3)
  })
  console.log('Object photos and narration passed: packed parts, distance, visibility, walls, inspection, modal and replay.')
} finally {
  await browser?.close()
  await server.close()
}
