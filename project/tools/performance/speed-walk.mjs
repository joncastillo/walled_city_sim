// node tools/performance/speed-walk.mjs [dist] [--now] : plays a finished build on this computer's graphics card, walks her along
// a fixed route, and says how smooth it was, which code ran in each freeze, and how many drawn things could be seen.
//
// Build with names kept, or the freezes list one-letter functions: npx vite build --minify false --outDir .local/dist-new
// It waits until the card has had room and rest for five minutes: another program there would spoil the numbers, and a
// film made in many shots leaves the card for a minute or two between them. --now does not wait.
// The report goes to .local/speed/ as well, one file a run, to compare.
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { byPlace, freezes, profileReader } from './speed-report.mjs'

const args = process.argv.slice(2), dist = args.find(arg => !arg.startsWith('--')) ?? 'dist'
const route = 'alley,coverA,meiDoor,meiLanding4,meiHome,meiDoor,wingDoor,wingHall3'
// Where to count what can be seen: x, y, z and the way she faces.
const lookouts = { 'alley, middle': [-.2, 0, -2.1, 0], 'alley, entrance': [-.2, 0, 1.3, 0], "Mei's stairs": [-2.8, 2.9, -3.5, 1], "Kwong Wing's stairs": [-5.8, 4, -7.8, 0] }
const roomMB = 18000, restful = 25
const pause = ms => new Promise(resolve => setTimeout(resolve, ms))
const said = text => console.log(new Date().toTimeString().slice(0, 8) + ' ' + text)

function card() {
  const [free, busy] = execFileSync('nvidia-smi', ['--query-gpu=memory.free,utilization.gpu', '--format=csv,noheader,nounits']).toString().split(',').map(Number)
  return { free, busy }
}
async function waitForCard() {
  for (let calm = 0, told = 0; calm < 30; await pause(10000)) {
    const { free, busy } = card()
    calm = free >= roomMB && busy <= restful ? calm + 1 : 0
    if (!calm && Date.now() - told > 600000) { said('waiting for the card: ' + free + ' MB free, ' + busy + '% busy'); told = Date.now() }
  }
}

// Runs in the page before anything else: notes every frame once 'on' is set.
function recorder() {
  const next = window.requestAnimationFrame.bind(window), notes = window.speedNotes = { on: false, frames: [] }
  let last = 0
  window.requestAnimationFrame = step => next(now => {
    const began = performance.now()
    try { step(now) } finally {
      const at = window.kowloonView?.scene.userData.walker?.position
      if (notes.on && at) notes.frames.push({ at: began, gap: now - last, script: performance.now() - began, place: [at.x, at.y, at.z] })
      last = now
    }
  })
}

// Draws one frame with a question to the card for each thing: did any of it show?
function countSeen() {
  const { renderer, scene, camera } = window.kowloonView, gl = renderer.getContext(), draw = renderer.renderBufferDirect, asked = []
  let frames = 0
  // Neighbours joined into one call could not be told apart (tools/three-patch.ts).
  globalThis.__drawAlone = true
  return new Promise(done => requestAnimationFrame(function step() {
    frames++
    if (frames === 2) renderer.renderBufferDirect = function (...all) {
      if (all[1] !== scene) return draw.apply(this, all)
      const question = gl.createQuery()
      gl.beginQuery(gl.ANY_SAMPLES_PASSED, question)
      draw.apply(this, all)
      gl.endQuery(gl.ANY_SAMPLES_PASSED)
      asked.push({ question, view: all[0] === camera ? 'view' : 'reflections' })
    }
    if (frames === 3) { renderer.renderBufferDirect = draw; globalThis.__drawAlone = false }
    if (frames < 20) return requestAnimationFrame(step)
    const count = {}
    for (const { question, view } of asked) {
      const sum = count[view] ??= { drawn: 0, seen: 0 }
      sum.drawn++
      if (gl.getQueryParameter(question, gl.QUERY_RESULT)) sum.seen++
      gl.deleteQuery(question)
    }
    done(count)
  }))
}

if (!args.includes('--now')) await waitForCard()
const server = await preview({ build: { outDir: dist }, preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] })
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } }), errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.addInitScript(recorder)
  said('loading ' + dist)
  const began = Date.now(), steps = []
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port + '/play?stats&walk=' + route, { waitUntil: 'commit' })
  // What the loading screen says, and when it said it first.
  const watch = setInterval(() => page.evaluate(() => document.querySelector('#startup span')?.textContent).then(text => {
    if (text && text !== steps.at(-1)?.text) steps.push({ text, at: Math.round((Date.now() - began) / 1000) })
  }, () => {}), 500)
  await page.waitForFunction(() => window.kowloonView?.scene.userData.walker && (document.querySelector('#startup')?.checkVisibility() ?? false) === false,
    null, { timeout: 1200000, polling: 250 })
  clearInterval(watch)
  const report = { dist, when: new Date().toISOString(), loadSeconds: Math.round((Date.now() - began) / 1000), cardAtStart: card(),
    // How long each step showed, in seconds, and the times the game took of its own steps.
    loading: steps.map(({ text, at }, i) => [text, (steps[i + 1]?.at ?? Math.round((Date.now() - began) / 1000)) - at]),
    game: await page.evaluate(() => Object.fromEntries(['kowloonShapes', 'kowloonFreed', 'kowloonFarRoadMs', 'kowloonShaderMs', 'kowloonSent']
      .map(name => [name, window[name]]))) }
  said('loaded in ' + report.loadSeconds + ' s, walking')

  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Profiler.enable')
  await cdp.send('Profiler.setSamplingInterval', { interval: 500 })
  await cdp.send('Profiler.start')
  const markAt = await page.evaluate(() => {
    const from = performance.now()
    ;(function speedMark() { while (performance.now() < from + 20); })()
    window.speedNotes.on = true
    return from
  })
  const place = () => page.evaluate(() => window.speedNotes.frames.at(-1)?.place.map(v => v.toFixed(2)).join())
  for (let last = '', still = 0; still < 4 && Date.now() - began < 2400000;) {
    await pause(5000)
    const now = await place()
    still = now === last ? still + 1 : 0
    last = now
  }
  const { profile } = await cdp.send('Profiler.stop')
  // In parts, as one long list is more than the browser hands over at once.
  const frames = []
  for (let part; (part = await page.evaluate(from => window.speedNotes.frames.slice(from, from + 1500), frames.length)).length;) frames.push(...part)
  await page.evaluate(() => { window.speedNotes.on = false })
  const read = profileReader(profile, 'speedMark', markAt)
  report.places = byPlace(frames)
  report.freezes = freezes(frames).sort((a, b) => b.script - a.script).slice(0, 15)
    .map(({ at, script, place }) => ({ script: Math.round(script), place: place.map(v => +v.toFixed(1)).join(), ...read(at, at + script) }))

  said('counting what can be seen')
  report.seen = {}
  for (const [name, [x, y, z, yaw]] of Object.entries(lookouts)) {
    await page.evaluate(([x, y, z, yaw]) => { const { walker } = window.kowloonView.scene.userData; walker.position.set(x, y, z); walker.rotation.y = yaw }, [x, y, z, yaw])
    await pause(5000)
    report.seen[name] = await page.evaluate(countSeen)
  }
  report.errors = errors
  mkdirSync('.local/speed', { recursive: true })
  const out = '.local/speed/' + report.when.slice(0, 16).replace(/[:T]/g, '-')
  writeFileSync(out + '.json', JSON.stringify(report, null, 1))
  writeFileSync(out + '.cpuprofile', JSON.stringify(profile))
  for (const [text, seconds] of report.loading) if (seconds) console.log(String(seconds).padStart(5) + ' s  ' + text)
  console.log(JSON.stringify(report.game))
  console.table(report.places)
  for (const freeze of report.freezes) console.log(freeze.script + ' ms at ' + freeze.place + '\n  itself: ' + freeze.own.join(', ') + '\n  within: ' + freeze.within.join(', '))
  for (const [name, count] of Object.entries(report.seen)) console.log(name + ': ' + Object.entries(count).map(([view, { drawn, seen }]) => view + ' ' + seen + ' seen of ' + drawn + ' drawn').join(', '))
  if (errors.length) console.log('errors: ' + errors.slice(0, 5).join(' | '))
  said('written to ' + out + '.json')
} finally {
  await browser.close()
  await server.close()
}
