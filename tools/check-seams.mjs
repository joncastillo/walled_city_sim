import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
let browser
try {
  await server.listen()
  browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage({ viewport: { width: 640, height: 400 } })
  const errors = new Set()
  page.on('pageerror', (error) => errors.add(error.message))
  page.on('console', (msg) => {
    if (msg.text().startsWith('Overlapping ') || msg.type() === 'error') errors.add(msg.text())
  })
  for (const query of ['', '?home=original']) {
    await page.goto(server.resolvedUrls.local[0] + query)
    await page.waitForSelector('canvas[data-seams]', { timeout: 25000 })
    if ((await page.getAttribute('canvas', 'data-seams')) !== '0')
      errors.add('Scene has overlapping faces')
  }
  await page.evaluate(async () => {
    const { openAt, placeAt } = await import('/world/kowloon/navigation.ts')
    function walk(x, z, toX, toZ, destination) {
      for (let i = 0; i <= 400; i++) {
        if (!openAt(x + ((toX - x) * i) / 400, z + ((toZ - z) * i) / 400))
          throw Error('Blocked approach to ' + destination)
      }
      if (placeAt(toX, toZ) !== destination) throw Error('Wrong destination ' + destination)
    }
    walk(0, 8, 15.8, 8, 'South street')
    walk(15.8, 8, 15.8, 14, 'Sundries shop')
    const { southDogleg, laneStart } = await import('/world/kowloon/kwong-ming/workshop/map.ts')
    const { entry, bend, turn, exit } = southDogleg
    const {front} = await import('/world/kowloon/kwong-ming/workshop/home-plan.ts')
    walk(0, laneStart, 0, front+.71, 'Neighbouring flat')
    walk(0, front+.71, 2.55, front+.71, 'Neighbouring flat')
    if (openAt(2.65, front)) throw Error('Washroom opens into the alley')
    walk(0, laneStart, entry, laneStart, 'Kwong Ming Street')
    walk(entry, laneStart, entry, bend, 'Kwong Ming Street')
    walk(entry, bend, turn, bend, 'Kwong Ming Street')
    walk(turn, bend, turn, exit - 0.4, 'Kwong Ming Street')
    if (openAt(turn, exit + 0.2) || openAt(entry - 1.5, laneStart) ||
      openAt(entry, bend + 1.5) || openAt(turn, bend - 1.5))
      throw Error('Dogleg boundary or landing is open')
    walk(0, -1.1, -4.265, -1.1, 'Stairwell')
    walk(-4.265, -1.1, -4.265, -5.02, 'First floor')
    walk(-4.265, -5.02, -6.2, -5.02, 'First floor')
    walk(-6.2, -5.02, -6.2, -1.1, 'First floor')
    walk(-6.2, -1.1, -18, -1.1, 'Second floor')
    if (openAt(-5.04, -1.1)) throw Error('Open stair divider')
    walk(-9.35, -1.1, -9.35, -4, "Mei's home")
    walk(-9.35, -2.9, -11.7, -2.9, "Mei's home")
    walk(-11.7, -2.9, -11.7, -4.65, "Mei's home")
    walk(-18, -1.1, -18, 2, 'Laundry')
    walk(-18, -1.1, -46, -1.1, 'Rooftop')
    walk(-46, -1.1, -18, -1.1, 'Second floor')
    const { elevation, ceilingAt } = await import('/world/kowloon/navigation.ts')
    for (let x=-18; x>-46; x-=.04) {
      const y = elevation(x,-1.1)
      if (Math.abs(y-elevation(x-.04,-1.1)) > .07 || ceilingAt(x,-1.1)-y < 2.1)
        throw Error('Broken stair transition at '+x)
    }
    if (openAt(-49,-1.1) || openAt(-43,3.4)) throw Error('Unprotected roof edge')
    const { points, gate, branches, centerAt } = await import('/world/kowloon/tung-tau-tsuen/approach/plan.ts')
    for (const [i, b] of points.entries()) {
      if (!i) continue
      const a = points[i - 1]
      walk(a.x, a.z, b.x, b.z, b === gate ? 'Tung Tau Tsuen Road' : 'North passage')
    }
    for (const lane of branches) {
      const d = lane.length - 0.4
      walk(centerAt(lane.z), lane.z, lane.x + (lane.side + lane.shear * lane.slope) * d,
        lane.z + lane.slope * d, 'North passage')
    }
    if (openAt(2, -12)) throw Error('Unexpected east crossing at 12A')
    walk(gate.x, gate.z, gate.x, gate.z - 12, 'Tung Tau Tsuen Road')
    for (const radius of [0.21, 0.3]) {
      for (let i = 0; i <= 100; i++) {
        if (!openAt((-1.97 * i) / 100, 3, radius) || !openAt(-1.97, 3 - i * 0.018, radius))
          throw Error('Blocked salon approach for radius ' + radius)
      }
    }
  })
  if (errors.size) throw new Error([...errors].join('\n'))
  console.log('No exposed overlaps detected in either home layout.')
} finally {
  await browser?.close()
  await server.close()
}
