import { chromium, devices } from 'playwright'
import { createServer } from 'vite'
import { watchPage } from '../build-steps.mjs'

const startupTimeout = Number(process.env.SEAM_START_TIMEOUT_MS ?? 360000)
if (!Number.isInteger(startupTimeout) || startupTimeout <= 0) throw Error('SEAM_START_TIMEOUT_MS must be a positive integer')
const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, logLevel: 'error' })
let browser, stopWatch
try {
  await server.listen()
  // CHROME_ARGS adds browser start options. Without any, headless Chrome draws on the processor and takes most of
  // its cores for the whole check (17 minutes on 2026-12-25). "--enable-gpu --use-angle=d3d11 --ignore-gpu-blocklist"
  // draws on the graphics card, but this check hung twice with them that day, so they are not the default.
  const args = (process.env.CHROME_ARGS || '').split(' ').filter(Boolean)
  browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH, args } : { channel: 'chrome', args })
  const page = await browser.newPage({ viewport: { width: 640, height: 400 } })
  stopWatch = watchPage(page, 30000)
  const errors = new Set()
  page.on('pageerror', (error) => errors.add(error.message))
  page.on('console', (msg) => {
    if (msg.text().startsWith('Overlapping ') || msg.type() === 'error') errors.add(msg.text())
  })
  // The street took over 150 s to load on this test server on 2026-12-24, so the waits allow six minutes.
  await page.goto(server.resolvedUrls.local[0] + '?area=lane&checkWing&graphics=play', { waitUntil: 'commit', timeout: 150000 })
  // The page can load a second time while it starts (the test server reloads it when it finds a new dependency), and
  // the canvas is gone meanwhile. So both marks are read in one step, and a vanished canvas is waited for once more.
  let loads = 0
  page.on('framenavigated', frame => { if (frame === page.mainFrame()) loads++ })
  const marks = () => page.evaluate(() => ({ wing: document.documentElement.dataset.wingChecked, seams: document.querySelector('canvas')?.dataset.seams }))
  // When the game never gets ready, say what it printed: a part that breaks at start shows nowhere else.
  await page.waitForSelector('canvas[data-seams]', { timeout: startupTimeout }).catch(problem => {
    throw Error('ERROR: the game did not start: ' + ([...errors].join(' | ').slice(0, 1500) || problem.message))
  })
  let found = await marks()
  if (found.seams === undefined) {
    console.log('The canvas went away after it was ready (' + loads + ' page loads). Waiting for it again.')
    await page.waitForSelector('canvas[data-seams]', { timeout: startupTimeout })
    found = await marks()
  }
  if (found.wing !== 'true') throw Error(found.wing || 'Missing building alignment check')
  if (found.seams !== '0') errors.add('Scene has overlapping faces')
  await page.evaluate(async () => {
    const { openAt, placeAt } = await import('/world/kowloon/navigation.ts')
    function walk(x, z, toX, toZ, destination) {
      for (let i = 0; i <= 400; i++) {
        if (!openAt(x + ((toX - x) * i) / 400, z + ((toZ - z) * i) / 400))
          throw Error('Blocked approach to ' + destination)
      }
      if (placeAt(toX, toZ) !== destination) throw Error('Wrong destination ' + destination + ' got ' + placeAt(toX, toZ))
    }
    // Walk parallel to the salon, cross its threshold, and check both jambs.
    const {building} = await import('/world/kowloon/buildings/mei-building/index.ts')
    const front = building.lot.east, centre = building.shop.z + .88
    for (const offset of [.25,.5,.75]) {
      for (let i=0;i<=160;i++) {
        const z = centre - 1.2 + i * .02
        if (!openAt(front+offset,z)) throw Error('Invisible salon obstruction at '+[front+offset,z])
      }
    }
    for (let i=0;i<=100;i++) if (!openAt(-2.03*i/100,centre)) throw Error('Salon door blocked')
    for (const dz of [-.5,.5]) if (openAt(front,centre+dz)) throw Error('Walked through salon jamb')
    // Continue past the former pole and the return of the demolished barber shop.
    for (const x of [-1.06,-.85,-.64,-.42,0,.38]) {
      for (let i=0;i<=440;i++) {
        const z = -4.06 + i * .02
        if (!openAt(x,z,.21,.006)) throw Error('Blocked pavement beside salon at '+[x,z])
      }
    }
    if (openAt(1.12,3.55)) throw Error('Walked through the washstand')
    walk(0,.64,3.2,.64,'Provisions shop')
    if(openAt(2,-4.74,.21,0) || openAt(1.1,-3.54,.21,0) || openAt(1.1,-1.3,.21,0) || openAt(3.1,-3.8,.21,0))
      throw Error('Noodle workshop partition, windows or roller')
    walk(0,-2.45,1.95,-2.45,'Noodle workshop')
    walk(1.95,-2.45,2.4,-2.92,'Noodle workshop')
    walk(2.4,-2.92,3.8,-2.95,'Noodle workshop')
    walk(0,-6,2,-6,'Repair stall')
    walk(2,-6,2.6,-5.55,'Repair stall')
    walk(2.6,-5.55,4,-5.55,'Repair stall')
    walk(3.2,.64,5.61,.92,'Provisions shop')
    const { wellEntry: mouth, wellView } = await import('/world/kowloon/buildings/kwong-wing/site.ts')
    walk(0,wellView.z,-4,wellView.z,'Lightwell')
    walk(wellView.x,-6.85,wellView.x,wellView.z,'Lightwell')
    for (const z of [mouth.north+.12,mouth.south-.12]) for (const x of [mouth.east-.12,mouth.west+.18])
      if (openAt(x,z,.21,0)) throw Error('Walked through the light well passage wall')
    if (openAt(1.5,1.75)) throw Error('Walked through shop window')
    const {streetPoint,turn,bend,mid} = await import('/world/kowloon/survey/south.ts')
    const basin = streetPoint(15.8,5.9)
    if (openAt(basin.x,basin.z)) throw Error('Walked through the washing trough')
    const {starts}=await import('/world/kowloon/starts.ts')
    for (const name of ['arrival','cycleFront','cycleInside','mechanic','outside','shop','butcher',
      'delivery','southShops','dentist','dentistInside','wahSing','wahSingInside']) {
      const {x,z}=starts[name]
      if(!openAt(x,z)) throw Error('Blocked start '+name)
    }
    const { laneStart } = await import('/world/kowloon/survey/map.ts')
    walk(0, laneStart, 0, 8.32, 'Water standpipe')
    if (openAt(0, 8.85) || openAt(0, 10)) throw Error('Former flat is open')
    if (!openAt(-2, laneStart) || openAt(-3.9, 8.98)) throw Error('Parked west gate')
    if (!openAt(-2,-18.82) || openAt(-3.8,-19.49)) throw Error('West return by the stack')
    if (openAt(-1.7, -12)) throw Error('Walked through the west wall')
    walk(0, laneStart, 6.5, laneStart+bend(6.5), 'South passage')
    walk(5.5, laneStart+bend(5.5), 5.5, 5.2+bend(5.5), 'Bicycle repair')
    const { elevation, ceilingAt, walkingHeight } = await import('/world/kowloon/navigation.ts')
    let y = 0, x = 0, z = -3.6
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
    const south = [{x:0,z:laneStart},{x:1.5,z:laneStart}, ...turn(0),
      streetPoint(12.4,mid), streetPoint(14.3,7), streetPoint(17.7,7),streetPoint(23,mid),streetPoint(23.92,mid)]
    for (const route of [south,[...south].reverse()]) {
      x=route[0].x; z=route[0].z; y=0
      for (const pt of route.slice(1)) traverse(pt.x,pt.z)
    }
    // Mei's building is checked on its own by tools/scene-checks/check-building.mjs.
    // Kwong Wing: in at the street door, up the one stair to every room and the roof, and back down.
    const wing = await import('/world/kowloon/buildings/kwong-wing/plan.ts')
    const hood = wing.landingHood, face = wing.stair.end - hood.depth
    for (const radius of [.17, .21]) {
      const clear = (x, z, y = hood.floor) => openAt(x, z, radius, y + .006)
      if (clear(face - radius + .001, hood.z)) throw Error('Inside 1/F screen')
      if (!clear(face - radius - .001, hood.z) ||
          !clear(face - .8 * radius, hood.z - hood.width / 2 - .8 * radius))
        throw Error('Blocked beside 1/F screen')
      if (!clear(face, hood.z, (wing.floorY(2) + wing.floorY(3)) / 2)) throw Error('Screen on 2/F')
    }
    const entry = (wing.door.from + wing.door.to) / 2
    if (openAt(-1.6,wing.door.from+.14,.1,0)) throw Error('Walked through folded gate')
    x=0; z=entry; y=elevation(x,z)
    traverse(-2.4,entry)
    let feet = y + .006
    for (let frame = 0; frame < 600; frame++) feet = walkingHeight(x,z,feet)
    if (Math.abs(feet-.006) > .0001 || !openAt(x,z,.21,feet)) throw Error('Drifted off the entrance floor: '+feet)
    traverse(-2.4,-6.85); traverse(-7.8,-6.85); traverse(-7.8,-8)
    // Follow the full 1/F corridor, including the blind end beyond flat A.
    const hallX = (wing.lot.west + wing.corridor) / 2
    const endZ = wing.lot.north + .35
    traverse(hallX,-8)
    traverse(hallX,endZ)
    if (openAt(hallX,wing.lot.north+.1,.21,y)) throw Error('Walked into the 1/F end wall')
    traverse(hallX,-8)
    for (let n=1;n<wing.top;n++) {
      for (const [bay,kind] of wing.floors[n].entries()) {
        if (!wing.openFlat(n,bay)) throw Error('Closed flat on '+n+'/F in bay '+'ABC'[bay])
        // Turn after the open leaf and before the sewing table.
        const door=wing.doorZ(bay), open=wing.bays[bay][1]-1.15, turn=-6.25
        traverse(-8.4,-7.9); traverse(-8.4,door); traverse(turn,door); traverse(turn,open); traverse(-5,open)
        if (!placeAt(x,z,y).startsWith(wing.flats[kind].name)) throw Error('Not inside '+kind+' on floor '+n+': '+placeAt(x,z,y))
        traverse(turn,open); traverse(turn,door); traverse(-8.4,door); traverse(-8.4,-7.9)
      }
      traverse(-7.8,-8); traverse(-4.6,-8); traverse(-4.6,-6.85); traverse(-7.8,-6.85); traverse(-7.8,-8)
      if (Math.abs(y-wing.floorY(n+1))>.02) throw Error('Stair misses floor '+(n+1)+': '+y)
    }
    traverse(-8.62,-7.9); traverse(-8.62,-12.5); traverse(-6,-12.5)
    if (placeAt(x,z,y)!=='Kwong Wing rooftop') throw Error('Kwong Wing roof: '+placeAt(x,z,y))
    traverse(-8.62,-12.5); traverse(-8.62,-7.9); traverse(-7.8,-7.9)
    for (let n=wing.top-1;n>=1;n--) { traverse(-7.8,-6.85); traverse(-4.6,-6.85); traverse(-4.6,-8); traverse(-7.8,-8) }
    traverse(-7.8,-6.85); traverse(-2.4,-6.85); traverse(-2.4,entry); traverse(0,entry); traverse(0,-6.85)
    if (Math.abs(y)>.02) throw Error('Kwong Wing return: '+y)
    for (let z=-6.8;z>-11;z-=.02) {
      if (!openAt(0,z) || Math.abs(elevation(0,z)-elevation(0,z-.02))>.12) throw Error('Alley step at '+z)
    }
    const { points, gate } = await import('/world/kowloon/ground/tung-tau-tsuen/approach/plan.ts')
    const { businesses } = await import('/world/kowloon/ground/tung-tau-tsuen/shops/plan.ts')
    const { startAt } = await import('/world/kowloon/starts.ts')
    for (const shop of businesses) {
      const front = startAt(shop.id), inside = startAt(shop.id + 'Inside')
      walk(front.x, front.z, inside.x, inside.z, shop.name)
      if (openAt(inside.x - 1, gate.z + 1.5)) throw Error('Walked through ' + shop.name + ' counter')
    }
    const { link } = await import('/world/kowloon/crossing.ts')
    const centreX = (link.from + link.to) / 2
    for (let at = link.north; at <= link.south; at += .04) {
      if (!openAt(centreX,at,.21,link.y) || elevation(centreX,at,link.y) !== link.y)
        throw Error('Broken workshop crossing at ' + at)
    }
    const path = [{x:0,z:-18}, ...points, {x:gate.x,z:gate.z-1}]
    for (const route of [path, [...path].reverse()]) {
      x=route[0].x; z=route[0].z; y=0
      for (const p of route.slice(1)) traverse(p.x,p.z)
    }
    if (placeAt(gate.x,gate.z-1) !== 'Tung Tau Tsuen Road') throw Error('Road missing')
    if (openAt(1.3,points[0].z-1)) throw Error('Walked through north wall')
  })
  // Exercise the actual Vite asset URLs, including load and eviction.
  await page.evaluate(async () => {
    const { laneStudyGoods } = await import('/world/kowloon/ground/south/walk/lane-studies-goods.ts')
    const group = laneStudyGoods(), displays = []
    group.updateMatrixWorld()
    group.traverse(o => { if (o.userData.updateDetail) displays.push(o) })
    if (displays.length < 3) throw Error('Missing South Street displays')
    for (const mesh of displays) {
      const far = mesh.geometry, eye = mesh.getWorldPosition(mesh.position.clone())
      const update = mesh.userData.updateDetail
      for (let i = 0; i < 100 && mesh.geometry === far; i++) {
        update(eye)
        await new Promise(resolve => setTimeout(resolve, 50))
      }
      if (mesh.geometry === far) throw Error('Missing close geometry for ' + mesh.count + ' instances')
      update(eye.set(100,0,0))
      if (mesh.geometry !== far) throw Error('Detail stayed loaded after leaving')
    }
  })
  stopWatch()
  await page.close()
  // Phones merge geometry differently, so start the game as a phone too.
  const phone = await browser.newContext({ ...devices['iPhone 13'], defaultBrowserType: undefined })
  const small = await phone.newPage()
  stopWatch = watchPage(small, 30000)
  small.on('pageerror', (error) => errors.add('Phone: ' + error.message))
  small.on('console', (msg) => { if (msg.type() === 'error') errors.add('Phone: ' + msg.text()) })
  await small.goto(server.resolvedUrls.local[0] + '?area=lane&graphics=play', { waitUntil: 'commit', timeout: 150000 })
  await small.waitForFunction(() => {
    const status = document.querySelector('#startup')
    return status.hidden || status.textContent.includes('could not start')
  }, null, { timeout: startupTimeout })
  if (!(await small.evaluate(() => document.querySelector('#startup').hidden))) errors.add('Phone: the game did not start')
  if (errors.size) throw new Error([...errors].join('\n'))
  console.log('No exposed overlaps detected on the compact map.')
} finally {
  stopWatch?.()
  await browser?.close()
  await server.close()
}
