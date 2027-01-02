// CHROMIUM_PATH=/usr/bin/chromium node tools/scene-checks/check-proximity.mjs
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({
  plugins: [{
    name: 'proximity-fixture',
    resolveId(id) { if (id === '/test-three.js') return id },
    load(id) { if (id === '/test-three.js') return "export * from 'three'; export { describe } from '/shared-engine/entities.ts'" },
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
    // This fixture tests the nearby objects on a return visit.
    const { writtenNarrations } = await import('/game/documentary/index.ts')
    const intro = writtenNarrations('intro-demolition', 'en')
    localStorage.setItem('culture-heard', JSON.stringify(intro.triggered.map((_, i) => 'intro-demolition:' + i)))
    const { discovery } = await import('/apps/discovery.ts')
    const { batch } = await import('/shared-engine/objects.ts')
    const T = await import('/test-three.js')
    const { tag } = await import('/engine/tag.ts')
    const { describe } = T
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
    check(-2.5, 3, undefined, true) // The photo clears, but Mei finishes the thought.
    game.update(10)
    check(0, 0, 'study-8')
    check(5, 0, 'study-7')
    check(5, -3) // Behind the camera.
    check(5, 3)
  })
  console.log('Object photos and narration passed: packed parts, distance, visibility, walls, inspection, modal and replay.')
  // A fresh page gives the real dialogue modules a deterministic audio clock.
  await page.reload()
  await page.evaluate(async () => {
    localStorage.removeItem('culture-heard')
    localStorage.setItem('tongue', 'en')
    const T = await import('/test-three.js')
    const { describe } = T
    const { documentary } = await import('/game/documentary/index.ts')
    const { chat, chatting } = await import('/game/dialogue/chat.ts')
    const { talk } = await import('/world/kowloon/ground/kwong-ming/keung/talk.ts')
    let time = 0, starts = 0, interrupted = 0
    const requests = []
    window.fetch = async url => {
      requests.push(url)
      return { arrayBuffer: async () => new ArrayBuffer(0) }
    }
    window.AudioContext = class {
      get currentTime() { return time }
      resume() {}
      async decodeAudioData() { return { duration: 1 } }
    }
    class Output { connect(target) { return target } }
    window.GainNode = window.DelayNode = Output
    window.AudioBufferSourceNode = class extends Output {
      start(at) { starts++; this.end = at + 1 }
      stop() { if (time < this.end) interrupted++ }
    }
    const scene = new T.Scene(), mei = new T.Group(), neighbour = new T.Group()
    scene.add(mei, neighbour)
    describe(neighbour, 'person', 'porter')
    neighbour.userData.doc = 'shop-noodle-maker'
    neighbour.position.z = -1
    const parent = document.querySelector('main')
    const notes = documentary(parent)
    const chats = chat(scene, mei, () => [], notes.stop)
    const keeper = talk({ say() {}, hush() {} }, () => undefined, parent)
    const flush = () => new Promise(resolve => setTimeout(resolve, 0))
    const sign = 'lane-sign-well-water'
    function interrupt() {
      notes.inspect(sign)
      notes.replay(sign, 0)
      if (notes.approach(['intro-demolition'])) throw Error('Unexpected approach')
    }
    notes.inspect('can')
    interrupt()
    chats.update(3)
    if (chatting() || starts || requests.length !== 1) throw Error('Voice taken during loading')
    await flush()
    notes.update(20)
    interrupt()
    chats.update(1)
    if (chatting() || starts !== 1 || requests.length !== 1) throw Error('Suspended audio interrupted')
    time += 2
    notes.update(.01)
    chats.update(1)
    if (!chatting()) throw Error('Neighbour missed the next turn after ' + requests.join(', '))
    await flush()
    time += 2
    chats.update(.01)
    await flush()
    if (!document.querySelector('#chat').textContent.startsWith('Mei:')) throw Error('Expected a reply from Mei')
    interrupt()
    keeper.say(0)
    keeper.update(10)
    if (keeper.speaking || starts !== 3 || requests.length !== 3) throw Error('Interrupted the reply')
    time += 2
    chats.stop()
    keeper.update(.01)
    await flush()
    keeper.update(10)
    interrupt()
    if (!keeper.speaking || starts !== 4 || requests.length !== 4) throw Error('Lost the outage cue')
    time += 2
    keeper.update(.01)
    notes.inspect(sign)
    await flush()
    if (interrupted || starts !== 5 || !requests[4].endsWith(sign + '-read-en.mp3')) throw Error('Lost the reading')
    time += 2
    notes.update(.01)
    notes.update(8)
    // Every reply has a silent beat. A sign, a passing neighbour and a nearby
    // object's one-time remark must all wait, even when the caption disappears.
    const thought = document.querySelector('#thought')
    const caption = document.querySelector('#talk')
    if (!keeper.begin()) throw Error('Could not start the shop conversation')
    interrupt()
    for (let line = 1; line <= 6; line++) {
      if (!keeper.say(line)) throw Error('Missed line ' + line)
      interrupt()
      await flush()
      time += 2
      keeper.update(.01)
      if (keeper.speaking || !caption.hidden) throw Error('Line did not end')
      notes.update(.3)
      interrupt()
      chats.update(1)
      await flush()
      if (!thought.hidden || starts !== 5 + line) throw Error('Interruption after line ' + line)
    }
    keeper.stop()
    if (notes.approach(['intro-demolition'])) throw Error('No pause after the last reply')
    notes.update(2)
    if (!notes.approach(['intro-demolition'])) throw Error('Lost the deferred thought')
    await flush()
    if (interrupted || starts !== 12) throw Error('Conversation audio cut short')

    // A jump while the reply loads must clear the caption, free the voice and
    // invalidate the late clip. Leaving during a caption-only gap does the same.
    time += 2
    notes.update(.01)
    if (!keeper.say(1)) throw Error('Failed to restart')
    keeper.stop()
    notes.inspect(sign)
    await flush()
    if (!caption.hidden || thought.hidden || starts !== 13) throw Error('Late clip after leaving')
    time += 2
    notes.update(.01)
    document.querySelector('#tongue').value = 'off'
    if (!keeper.say(1)) throw Error('No caption-only turn')
    keeper.update(30)
    notes.inspect(sign)
    if (!thought.hidden || !caption.hidden) throw Error('Caption-only gap interrupted')
    keeper.stop()
    notes.inspect(sign)
    if (thought.hidden) throw Error('Voice still reserved after leaving')
  })
  console.log('Voice turns passed for loading, suspended audio, neighbours, all shop replies, captions and leaving.')
} finally {
  await browser?.close()
  await server.close()
}
