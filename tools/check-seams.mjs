import { chromium, devices } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, logLevel: 'error' })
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
  await page.goto(server.resolvedUrls.local[0] + '?area=lane', { waitUntil: 'commit', timeout: 150000 })
  await page.waitForSelector('canvas[data-seams]', { timeout: 150000 })
  if ((await page.getAttribute('canvas', 'data-seams')) !== '0') errors.add('Scene has overlapping faces')
  await page.evaluate(async () => {
    const { openAt, placeAt } = await import('/world/kowloon/navigation.ts')
    function walk(x, z, toX, toZ, destination) {
      for (let i = 0; i <= 400; i++) {
        if (!openAt(x + ((toX - x) * i) / 400, z + ((toZ - z) * i) / 400))
          throw Error('Blocked approach to ' + destination)
      }
      if (placeAt(toX, toZ) !== destination) throw Error('Wrong destination ' + destination + ' got ' + placeAt(toX, toZ))
    }
    walk(0,.64,3.2,.64,'Provisions shop')
    if(openAt(2,-4.74,.21,0) || openAt(1.1,-3.54,.21,0) || openAt(1.1,-1.3,.21,0) || openAt(3.1,-3.8,.21,0))
      throw Error('Noodle workshop partition, windows or roller')
    walk(0,-2.45,1.95,-2.45,'Noodle workshop')
    walk(1.95,-2.45,2.4,-2.92,'Noodle workshop')
    walk(2.4,-2.92,4.4,-2.95,'Noodle workshop')
    walk(0,-6,2,-6,'Repair stall')
    walk(2,-6,2.6,-5.55,'Repair stall')
    walk(2.6,-5.55,4,-5.55,'Repair stall')
    walk(3.2,.64,5.61,.92,'Provisions shop')
    walk(0,-5,-1.52,-5,'Common toilet')
    for (const z of [-5.7,-4.3]) for (const x of [-.91,-1.12])
      if (openAt(x,z,.21,0)) throw Error('Walked through ground toilet wall')
    if (openAt(1.5,1.75)) throw Error('Walked through shop window')
    // The south passage is open through to the south street.
    if (!openAt(12.3, 8) || !openAt(15.8, 8)) throw Error('South street is closed')
    const { laneStart } = await import('/world/kowloon/kwong-ming/workshop/map.ts')
    walk(0, laneStart, 0, 8.32, 'Water standpipe')
    if (openAt(0, 8.85) || openAt(0, 10)) throw Error('Former flat is open')
    if (!openAt(-1.4, laneStart) || openAt(-2, laneStart)) throw Error('West gate')
    if (openAt(-1.7, -12)) throw Error('Walked through the west wall')
    walk(0, laneStart, 6.5, laneStart, 'Kwong Ming Street')
    walk(5.5, laneStart, 5.5, 5.2, 'Bicycle repair')
    walk(0, -1.1, -4.265, -1.1, 'Stairwell')
    walk(-4.265, -1.1, -4.265, -5.02, 'First floor')
    walk(-4.265, -5.02, -6.2, -5.02, 'First floor')
    walk(-6.2, -5.02, -6.2, -1.1, 'First floor')
    walk(-6.2, -1.1, -13.7, -1.1, '1 / F')
    if (openAt(-5.04, -1.1)) throw Error('Open stair divider')
    walk(-18, -1.1, -18, 2, 'Laundry')
    const { elevation, ceilingAt, atHome } = await import('/world/kowloon/navigation.ts')
    if (atHome(0,10) || atHome(-9.35,-3,2.88) || !atHome(-9.35,-3,8.32)) throw Error('Incorrect delivery address')
    let y = 2.88, x = -13.7, z = -1.1
    function traverse(tx,tz) {
      const dx=(tx-x)/100, dz=(tz-z)/100
      for (let i=0;i<100;i++) {
        x+=dx
        z+=dz
        const h=elevation(x,z,y)
        if (!openAt(x,z,.21,y) || Math.abs(h-y)>.09 || ceilingAt(x,z,h)-h<2.1)
          throw Error('Stair transition at '+[x,z,y,h])
        y=h
      }
    }
    const {rearRooms} = await import('/world/kowloon/kwong-ming/workshop/upper/rear-plan.ts')
    const {household,pitch,sharedLevels} = await import('/world/kowloon/kwong-ming/workshop/upper/households.ts')
    for (const x of [-12.81,-12.94]) {
      if(openAt(x,-.7,.21,2.88) || !openAt(x,-1.19,.21,2.88))
        throw Error('First floor stair corner clearance')
    }
    for (let level=0;level<5;level++) {
      y=2.88+level*pitch
      for (const bay of level<2 ? [0,1] : level===2 ? [0,2] : [0,1,2]) {
        const {door,privatePan}=household(level,bay)
        traverse(door,-1.1)
        traverse(door,2)
        if(privatePan) traverse(door,3.81)
        if (Math.abs(y-2.88-level*pitch)>.01) throw Error('Wrong household elevation')
        traverse(door,-1.1)
      }
      for (const {door} of rearRooms[level]) {
        traverse(door,-1.1)
        traverse(door,-3)
        traverse(door,-1.1)
      }
      if (level===1) {
        traverse(household(1,1).door,1.51)
        traverse(household(1,0).door,1.51)
        traverse(-15.95,1.51)
        traverse(household(1,0).door,1.51)
        traverse(household(1,0).door,-1.1)
      }
      if (sharedLevels.includes(level)) {
        traverse(-6.91,-1.1)
        traverse(-9.35,-1.1)
      }
      if (level===2) {
        traverse(-9.35,-1.1)
        traverse(-9.35,-2.74)
        traverse(-8.74,-2.74)
        traverse(-8.74,-5.41)
        traverse(-9.32,-5.41)
        traverse(-8.74,-5.41)
        traverse(-8.74,-2.74)
        traverse(-9.35,-2.74)
        traverse(-11.5,-2.74)
        traverse(-11.5,-5.04)
        traverse(-11.5,-3.95)
        traverse(-12.12,-3.95)
        traverse(-12.12,-2.59)
        traverse(-11.43,-2.59)
        traverse(-11.43,-4.22)
        if (Math.abs(y-11.04)>.01) throw Error('Loft height')
        traverse(-11.43,-2.59)
        traverse(-12.12,-2.59)
        traverse(-12.12,-3.95)
        traverse(-11.5,-3.95)
        traverse(-11.5,-2.74)
        traverse(-9.35,-2.74)
        traverse(-9.35,-1.1)
      }
      traverse(-13.7,-1.1)
    }
    y=2.88
    const waypoints = [[-13.7,-1.1]]
    const { flights, homes } = await import('/world/kowloon/kwong-ming/workshop/upper/ascent.ts')
    for (let floor=1;floor<=flights;floor++) {
      waypoints.push([-13.7,-4.7],[-15.8,-4.7],[-15.8,-1.1])
      if (floor===1) waypoints.push([-18,-1.1],[-15.8,-1.1])
      if (floor<flights) waypoints.push([-13.7,-1.1])
    }
    waypoints.push([-21,-1.1])
    y=2.88; x=-13.7; z=-1.1
    // Landings without rooms behind them have shut doors.
    for (let level=5;level<flights;level++)
      if (openAt(-12.4,-1.1,.21,2.88+level*pitch)) throw Error('Walked through a shut landing door at level '+level)
    for (const point of waypoints) traverse(...point)
    if (placeAt(x,z,y)!=='Rooftop' || openAt(-26,z,.21,y)) throw Error('Roof access')
    for (const point of waypoints.reverse()) traverse(...point)
    if (Math.abs(y-2.88)>.01) throw Error('Return to first floor')
    // Kwong Wing: in at the street door, up the one stair to every room and the roof, and back down.
    const wing = await import('/world/kowloon/kwong-ming/wing-on/plan.ts')
    y=0; x=0; z=-6.75
    traverse(-2.4,-6.75)
    for (let n=0;n<wing.top;n++) {
      for (const [kind,from] of wing.floors[n]) {
        const at=wing.middle(from)
        traverse(-2.4,at); traverse(-6.4,at)
        if (!placeAt(x,z,y).startsWith(wing.names[kind])) throw Error('Not inside '+kind+' on floor '+n+': '+placeAt(x,z,y))
        traverse(-7.7,at); traverse(-2.4,at)
      }
      traverse(-2.4,-6.85); traverse(-5.6,-6.85); traverse(-5.6,-8); traverse(-2.6,-8)
      if (Math.abs(y-wing.floorY(n+1))>.02) throw Error('Stair misses floor '+(n+1)+': '+y)
    }
    traverse(-2.4,-12.5); traverse(-6,-12.5)
    if (placeAt(x,z,y)!=='Kwong Wing rooftop') throw Error('Kwong Wing roof: '+placeAt(x,z,y))
    traverse(-2.4,-12.5); traverse(-2.6,-8)
    for (let n=wing.top-1;n>=0;n--) { traverse(-5.6,-8); traverse(-5.6,-6.85); traverse(-2.4,-6.85); traverse(-2.6,-8) }
    traverse(-2.4,-6.75); traverse(0,-6.75)
    if (Math.abs(y)>.02) throw Error('Kwong Wing return: '+y)
    for (let z=-6.8;z>-11;z-=.02) {
      if (!openAt(0,z) || Math.abs(elevation(0,z)-elevation(0,z-.02))>.12) throw Error('Alley step at '+z)
    }
    const { points, gate } = await import('/world/kowloon/tung-tau-tsuen/approach/plan.ts')
    for (const [i, b] of points.entries()) {
      if (!i) continue
      const a = points[i - 1]
      walk(a.x, a.z, b.x, b.z, b === gate ? 'Tung Tau Tsuen Road' : 'North passage')
    }
    if (openAt(2, -12)) throw Error('Unexpected east crossing at 12A')
    const { businesses } = await import('/world/kowloon/tung-tau-tsuen/shops/plan.ts')
    for (const { x, name } of businesses)
      walk(gate.x + x, gate.z - .7, gate.x + x, gate.z + 2.75, name)
    walk(gate.x, gate.z, gate.x, gate.z - 12, 'Tung Tau Tsuen Road')
    const { salon, barberSpot } = await import('/world/kowloon/kwong-ming/workshop/salon.ts')
    const { layout } = await import('/world/kowloon/studies/hairdresser/layout.ts')
    for (const radius of [0.21, 0.3]) {
      const aisle = -1.97
      for (let i = 0; i <= 100; i++) {
        if (!openAt(aisle * i / 100, 3, radius) || !openAt(aisle, 3 + (barberSpot.z - 3) * i / 100, radius))
          throw Error('Blocked salon approach for radius ' + radius)
      }
      for (const z of layout.waiting) {
        if (openAt(salon.x + layout.waitingX, salon.z + z, radius))
          throw Error('Walkable salon waiting chair at ' + z)
      }
    }
  })
  // Phones merge geometry differently, so start the game as a phone too.
  const phone = await browser.newContext({ ...devices['iPhone 13'], defaultBrowserType: undefined })
  const small = await phone.newPage()
  small.on('pageerror', (error) => errors.add('Phone: ' + error.message))
  small.on('console', (msg) => { if (msg.type() === 'error') errors.add('Phone: ' + msg.text()) })
  await small.goto(server.resolvedUrls.local[0] + '?area=lane', { waitUntil: 'commit', timeout: 150000 })
  await small.waitForFunction(() => {
    const status = document.querySelector('#startup')
    return status.hidden || status.textContent.includes('could not start')
  }, null, { timeout: 150000 })
  if (!(await small.evaluate(() => document.querySelector('#startup').hidden))) errors.add('Phone: the game did not start')
  if (errors.size) throw new Error([...errors].join('\n'))
  console.log('No exposed overlaps detected on the compact map.')
} finally {
  await browser?.close()
  await server.close()
}
