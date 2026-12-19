import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'

const revision = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim()
const date = new Date().toLocaleDateString('sv-SE', { timeZone: 'Australia/Sydney' })
const motionReview = process.argv.includes('--motion-review')
const reviewRoot = '.local/reviews/handoff'
if (motionReview) await mkdir(reviewRoot, { recursive: true })
const dir = motionReview ? await mkdtemp(reviewRoot + '/' + revision + '-') :
  process.env.KOWLOON_CAPTURE || '.local/captures/' + date + '/' + revision
await mkdir(dir, { recursive: true })
async function recordHandoff(stage, next) {
  const state = { id: 'handoff', revision, stage, next, verdict: null }
  await writeFile(dir + '/run.json', JSON.stringify(state, null, 2) + '\n')
}
if (motionReview) await recordHandoff('capture', 'Check whether motion.mp4 finished before retrying.')
const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, logLevel: 'error' })
let browser
try {
  await server.listen()
  browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.text().startsWith('Overlapping ')) errors.push(msg.text())
  })
  // Advance the game by fixed steps so navigation and weather match between captures.
  await page.addInitScript(() => {
    window.requestAnimationFrame = (callback) => {
      window.frame = callback
      return 1
    }
    let time = 0
    window.move = (code, frames) => {
      if (code) dispatchEvent(new KeyboardEvent('keydown', { code }))
      for (let i = 0; i < frames; i++) window.frame((time += 50))
      if (code) dispatchEvent(new KeyboardEvent('keyup', { code }))
    }
  })
  async function capture(name, ...moves) {
    await page.waitForFunction(() => window.frame !== undefined, null, { polling: 50, timeout: 60000 })
    await page.evaluate(async () => (await import('/materials/scans.ts')).scansReady())
    await page.evaluate((sequence) => {
      for (const pair of sequence) window.move(...pair)
    }, moves)
    if (errors.length) throw Error(errors.join('\n'))
    await page.screenshot({ path: dir + '/' + name + '.jpg', type: 'jpeg', quality: 91 })
  }
  const url = server.resolvedUrls.local[0]
  const only = process.argv[2]
  const selected = process.env.KOWLOON_VIEWS?.split(',')
  const wants = name => only ? only === name : !selected || selected.includes(name)
  async function interaction(name, start, frames, keys) {
    if (!wants(name)) return
    await page.goto(url+'?start='+start)
    await page.waitForFunction(() => window.frame !== undefined, null, { polling: 50, timeout: 150000 })
    await page.selectOption('#tongue','off')
    await page.evaluate(() => window.move('',4))
    for (const key of keys) await page.keyboard.press(key)
    await capture(name, ['',frames])
    await page.evaluate(() => localStorage.removeItem('tongue'))
  }
  await interaction('tap','water',11,['f'])
  await interaction('mother','salon',11,['t','t'])
  await interaction('handoff','keeper',31,['t','t','t','t','t'])
  if(wants('moon')){
    await page.goto(url+'?start=moon&time=night')
    await capture('moon',['',6])
  }
  if(wants('night')){
    await page.goto(url+'?start=road&time=night')
    await capture('night',['',6])
  }
  if(wants('nightWindow')){
    await page.goto(url+'?start=drying&time=night')
    await capture('nightWindow',['',6])
  }
  for (const name of ['repair', 'alley', 'stock', 'noodles', 'provisions', 'meters', 'fresh','bounce', 'accounts', 'keeper', 'partition', 'slider', 'vent', 'kitchenette', 'joined', 'panFlat', 'firstHall', 'booths', 'streetWC', 'barWC', 'bar', 'metal', 'kitchen', 'sealedInside', 'sealedHall', 'loft', 'ladder', 'trades', 'shared', 'delivery', 'water', 'flats', 'sweep', 'storage', 'salon', 'steps', 'skyline', 'northFeed', 'southFeed', 'northSky', 'traffic', 'road', 'lips', 'transom', 'bicycles', 'grocer', 'clinic', 'herbs', 'roadUp', 'roadEdge', 'flat', 'home', 'threshold', 'bedside', 'conversion', 'sinkCorner', 'sink', 'grit', 'plumbing', 'tea', 'treatment', 'postman', 'shutter', 'boards', 'passage', 'outside', 'drying', 'line', 'laundry', 'shop', 'neighbours', 'washroom', 'renter', 'fourth', 'fifth', 'overlook', 'rooftop', 'lowerSteps', 'climb']) {
    if (!wants(name) && !(only === 'noodles' && name === 'bounce')
        && !(only === 'fresh' && name === 'provisions') && !(only === 'bedside' && name === 'home')
        && !(only === 'barber' && name === 'salon')) continue
    await page.goto(url + '?time=day&start=' + name + (name === 'transom' ? '&gate=closed' : ''))
    await capture(name, ['', 6])

  }
  if (only === 'crates') {
    await page.goto(url + '?time=day&start=alley')
    const steps = ['KeyW', 102]
    await capture(only, ['', 6], steps, ['KeyQ', 14])
  }
  if (wants('barber') || wants('stair')) {
    await page.goto(url + '?time=day&start=alley')
    if (wants('barber')) await capture('barber', ['', 6], ['KeyW', 23], ['KeyQ', 14])
    if (wants('stair')) {
      await page.goto(url + '?time=day&start=alley')
      await capture('stair', ['', 6], ['KeyW', 23], ['KeyQ', 17], ['KeyD', 35], ['KeyW', 16])
    }
  }
  if (wants('workshop')) {
    await page.goto(url)
    await capture('workshop', ['KeyW', 79], ['KeyE', 17], ['KeyW', 37], ['KeyQ', 12])
  }
  if (wants('rubber')) {
    await page.goto(url + '?preview=rubber')
    await capture('rubber', ['', 5])
  }
  if (only === 'bottle') {
    await page.goto(url + 'tools/bottle-study/', { waitUntil: 'commit' })
    await page.waitForFunction(() => typeof window.studyFrame === 'function', null, { polling: 100, timeout: 120000 })
    // The upright bottle used to pass through the keeper's forearm before pickup.
    await page.evaluate(() => {
      const previous = [], planted = []
      for (let frame = 0; frame < 360; frame++) for (const [take, pose] of window.studyFrame(frame).entries()) {
        // Compare consecutive local rotations. A flipped elbow can still clear the bottle.
        if (frame >= 87 && frame <= 221) pose.reachRotations.forEach((q, joint) => {
          const dot = q.reduce((sum, value, axis) => sum + value * previous[take][joint][axis], 0)
          const degrees = 2 * Math.acos(Math.min(1, Math.abs(dot))) * 180 / Math.PI
          if (!(degrees <= 30)) throw Error('Bottle arm snaps on take ' + take + ' at frame ' + frame)
        })
        if (frame >= 136 && frame <= 161) {
          // A roll about the forearm leaves the long axis of the palm aligned.
          const [x,,z] = pose.reachRotations[2]
          const bend = Math.acos(Math.max(-1, 1 - 2 * (x*x + z*z)))
          if (!(bend < Math.PI / 9)) throw Error('Wrist bends at shelf pickup on frame ' + frame)
        }
        if (frame === 142) planted[take] = [pose.ankleL, pose.ankleR]
        if (frame >= 142 && frame <= 204) {
          for (const [i, foot] of [pose.ankleL, pose.ankleR].entries()) {
            if (foot.some((v,j) => Math.abs(v-planted[take][i][j]) > .002)) throw Error('Foot slips on take ' + take + ' at frame ' + frame)
          }
        }
        const holding = frame >= 142 && frame <= 201 ? pose : frame >= 204 ? pose.mei : null
        if (holding) {
          const radial = key => [0,2].map(i => holding[key][i]-pose.bottle[i])
          const start = radial('gripR'), end = radial('endsR')
          const angle = Math.atan2(start[0]*end[1]-start[1]*end[0], start[0]*end[0]+start[1]*end[1])
          if (Math.abs(angle) < .85 || ['gripR','tipsR','endsR'].some(key => Math.abs(Math.hypot(...radial(key))-.038) > .009))
            throw Error('Fingers lose the bottle at frame ' + frame)
        }
        previous[take] = pose.reachRotations
        if (frame > 142 && frame < 219 && pose.bottle[1] < pose.pickupHeight &&
            pose.bottle[0] + .034 > pose.shelfFront) throw Error('Bottle lowers through the shelf at frame ' + frame)
        for (const actor of [pose, pose.mei]) for (const side of ['L', 'R']) {
          const a = actor['elbow' + side], b = actor['hand' + side]
          for (let step = 0; step <= 24; step++) {
            const [x, y, z] = a.map((start, i) => start + (b[i] - start) * step / 24 - pose.bottle[i])
            const gap = Math.hypot(x, y - Math.min(.272, Math.max(0, y)), z)
            if (!Number.isFinite(gap) || gap < .065) throw Error('Bottle crosses a forearm at frame ' + frame)
          }
        }
      }
    })
    for (const [name, frame] of [['shelf', 142], ['handoff', 201], ['seated', 359]]) {
      await page.evaluate(i => window.studyFrame(i), frame)
      await page.locator('main').screenshot({ path: dir + '/bottle-' + name + '.jpg' })
    }
    if (errors.length) throw Error(errors.join('\n'))
    if (motionReview) {
      const { renderReview } = await import('./bottle-study/render-review.mjs')
      await renderReview(page, dir)
      await recordHandoff('review', 'Compare motion.mp4 with the accepted take and record the verdict.')
    }
  }
  if (wants('flight')) {
    await page.goto(url + '?preview=facade')
    await capture('flight', ['', 48])
  }
  console.log('Screenshots saved in ' + dir)
} finally {
  await browser?.close()
  await server.close()
}
