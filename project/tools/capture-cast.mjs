import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const out = path.resolve('.local', 'cast-review', new Date().toISOString().replace(/[:.]/g, '-'))
fs.mkdirSync(out, { recursive: true })
console.log(out)
const labels = ['Neutral', 'Smile', 'Blink', 'Concern', 'Speaking', 'Candle', 'Warm', 'Profile']
const cast = 'keeper mum mei clerk elder barber customer porter'.split(' ')
const server = await createServer({
  optimizeDeps: { noDiscovery: true, include: ['three', 'three/addons/loaders/GLTFLoader.js'] },
  cacheDir: '.local/cast-review-vite',
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
  plugins: [
    {
      name: 'cast-preview',
      resolveId(id) {
        if (id === '/face-three.js') return id
      },
      load(id) {
        if (id === '/face-three.js') return "export * from 'three'"
      },
      configureServer(server) {
        server.middlewares.use('/face-test.html', async (_, res) => {
          res.setHeader('Content-Type', 'text/html')
          res.end(
            await server.transformIndexHtml(
              '/face-test.html',
              '<link rel="icon" href="data:,"><select id="textures"><option value="auto">Auto</option></select><div id="startup"></div><canvas></canvas>',
            ),
          )
        })
      },
    },
  ],
})
let browser
try {
  await server.listen()
  browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] })
  for (const tier of ['high', 'mid', 'low']) {
    const page = await browser.newPage(
      tier === 'low' ? { isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } } : {},
    )
    const issues = []
    page.on('pageerror', (e) => issues.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') issues.push(m.text())
    })
    await page.goto(server.resolvedUrls.local[0] + 'face-test.html?textures=' + tier)
    const results = await page.evaluate(
      async ({ tier, cast }) => {
        const T = await import('/face-three.js')
        const q = await import('/shared-engine/quality.ts')
        const { loadPeople, loadCrowd, person } = await import('/components/characters/people/index.ts')
        const { fitTextures } = await import('/engine/phone-textures.ts')
        const r = new T.WebGLRenderer({
          canvas: document.querySelector('canvas'),
          antialias: true,
          preserveDrawingBuffer: true,
        })
        r.setSize(720, 840)
        q.configureTextures(r.getContext())
        if (q.tier !== tier) throw Error(q.tier)
        await loadPeople(true)
        await loadCrowd()
        const scene = new T.Scene(),
          camera = new T.PerspectiveCamera(29, 360 / 420, 0.02, 15)
        scene.background = new T.Color('#283132')
        const key = new T.DirectionalLight(0xffe3ca, 1.8)
        key.position.set(2, 3, -2)
        const sky = new T.HemisphereLight(0xffeedc, 0xcdcab9, 1.5)
        scene.add(sky, key)
        const timings = (await import('/game/stories/prologue/voices/timing.json')).default
        const results = []
        for (const name of cast) {
          const a = person(name)
          scene.add(a.model)
          if (tier !== 'high') fitTextures(scene, tier === 'low' ? 512 : 1024)
          let skin, eye
          a.model.traverse((o) => {
            if (o.material?.specularIntensity === 0.22) skin = o.material
            if (o.material?.shininess === 260) eye = o.material
          })
          if (!skin?.normalMap || !eye) throw Error(name + ' missing maps or eyes')
          for (const side of [0, 1, 2, 3, 4, 5, 6, 7]) {
            const blink = (Math.PI * 0.5 - name.length + Math.PI * 4) / 1.49
            key.color.set(side === 5 ? 0xffa656 : side === 6 ? 0xffcb9b : 0xffeed9)
            key.intensity = side === 5 ? 0.9 : 1.8
            sky.intensity = side === 5 ? 0.42 : side === 6 ? 0.95 : 1.5
            key.position.set(2, side === 5 ? -1 : 3, -2)
            if (side === 3 || side === 4)
              a.say(
                [
                  [0, 'pp', 0.9],
                  [0.45, 'aa', 0.72],
                  [1, 'pp', 1],
                ],
                () => (side === 4 ? 0.48 : 0.07),
                'concerned',
              )
            else a.hush()
            a.update(side === 2 ? blink : 0, 2, side === 1 ? 0.85 : 0)
            a.model.traverse((o) => {
              if (o.morphTargetInfluences?.some((v) => !Number.isFinite(v)))
                throw Error(name + ' invalid expression')
            })
            const f = a.head.getWorldPosition(new T.Vector3()).add(new T.Vector3(0, 0.085, 0))
            camera.position
              .copy(f)
              .add(
                new T.Vector3(
                  side === 7 ? 0.65 : side === 1 ? 0.33 : 0,
                  0.015,
                  side === 7 ? 0 : side === 1 ? -0.56 : -0.65,
                ),
              )
            camera.lookAt(f)
            r.render(scene, camera)
            results.push([
              name + side,
              skin.map.image.width,
              skin.normalMap.image.width,
              r.domElement.toDataURL('image/jpeg', 0.95),
            ])
          }
          // Exercise actual voice cues through the rig without sending audio anywhere.
          for (const language of ['yue', 'en', 'tl']) {
            const line = timings['keeper-0-' + language]
            let t = 0
            a.say(line.cues, () => t, 'concerned')
            for (t = 0; t < line.seconds; t += 1 / 30) {
              a.update(t, 1 / 30)
              a.model.traverse((o) => {
                if (o.morphTargetInfluences?.some((v) => !Number.isFinite(v)))
                  throw Error(name + ' invalid ' + language + ' cue')
              })
            }
            a.hush()
            a.update(t, 1)
          }
          scene.remove(a.model)
        }
        return results
      },
      { tier, cast },
    )
    if (issues.length) throw Error(issues.join(' ').slice(0, 1000))
    for (const [id, w, h, data] of results) {
      if (id.endsWith('0')) console.log(tier, id, w, h)
      if (w !== { high: 3072, mid: 2048, low: 1024 }[tier] || h !== { high: 2048, mid: 1024, low: 512 }[tier])
        throw Error('Wrong face tier ' + id)
      fs.writeFileSync(path.join(out, tier + id + '.jpg'), Buffer.from(data.split(',')[1], 'base64'))
    }
    await page.close()
  }
  const links = cast.map((n) => '<a href="#' + n + '">' + n + '</a>').join(' ')
  const rows = cast
    .map(
      (n) =>
        '<section id="' +
        n +
        '"><h2>' +
        n +
        '</h2>' +
        ['high', 'mid', 'low']
          .map(
            (t) =>
              '<figure><figcaption>' + t + '</figcaption><a><img data-base="' + t + n + '"></a></figure>',
          )
          .join('') +
        '</section>',
    )
    .join('')
  fs.writeFileSync(
    path.join(out, 'index.html'),
    `<!doctype html><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1"><title>Kowloon | Cast review</title>
    <style>body{background:#172428;color:#f9ecd9;margin:2% auto;max-width:1600px;font:16px system-ui}
    a{color:#a8e2dd;margin-right:.8em}h2,nav,figcaption{text-transform:capitalize}
    section{scroll-margin-top:7em}figure{display:inline-block;width:33%;margin:0}img{width:100%}
    nav{position:sticky;top:0;background:#172428;padding:1em 0}select{font:inherit}</style>
    <h1>Cast review</h1><p>Fixed studio views. Click a face for full size. Low uses touch emulation.</p>
    <nav><select aria-label="Pose">${labels.map((l, i) => '<option value="' + i + '">' + l + '</option>').join('')}</select> ${links}</nav>
    ${rows}<script>const menu=document.querySelector('select')
    function show(){for(const i of document.images)i.parentNode.href=i.src=i.dataset.base+menu.value+'.jpg'}
    menu.onchange=show;show()</script>`,
  )
} finally {
  await browser?.close()
  await server.close()
}
