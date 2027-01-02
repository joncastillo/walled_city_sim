// Builds every area of world/kowloon/areas.ts the way a phone does and checks that it is no larger than it says and
// than one area may be, and that the areas at any start fit a phone together.
// Run after a build: node tools/scene-checks/check-areas.mjs [dist] [--write]
// With --write it puts the measured sizes in world/kowloon/area-sizes.json. Build again afterwards.
// CHROMIUM_PATH picks another browser.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { chromium, devices } from 'playwright'

const write = process.argv.includes('--write')
const dist = path.resolve(process.argv.slice(2).find(word => word !== '--write') ?? 'dist')
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json',
  '.svg': 'image/svg+xml' }
const server = http.createServer((request, response) => {
  const name = decodeURIComponent(new URL(request.url, 'http://x').pathname)
  let file = path.join(dist, name)
  const found = file.startsWith(dist + path.sep) && fs.existsSync(file) && !fs.statSync(file).isDirectory()
  if (!found) file = path.extname(name) ? null : path.join(dist, 'index.html')
  if (!file) return response.writeHead(404).end()
  response.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' })
  fs.createReadStream(file).pipe(response)
}).listen(0, '127.0.0.1')
await new Promise(resolve => server.once('listening', resolve))
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--use-angle=metal'] })
let wrong = 0
try {
  const { defaultBrowserType, ...phone } = devices['iPhone 14 Pro Max']
  const page = await (await browser.newContext(phone)).newPage()
  page.on('pageerror', error => { console.error(error.message); wrong++ })
  page.on('console', message => {
    if (/could not be built/.test(message.text())) { console.error(message.text()); wrong++ }
  })
  await page.goto('http://127.0.0.1:' + server.address().port + '/play?safe=1&start=alley&stats', { waitUntil: 'commit' })
  const playing = () => document.querySelector('#startup')?.hidden && window.kowloonAreas
  await page.waitForFunction(playing, null, { timeout: 120000, polling: 500 })
  const { all, room, limit, later, builtWhole } = await page.evaluate(() => window.kowloonAreas)
  for (const id of builtWhole) { console.error(`WRONG ${id} cannot be built by storey. Give it 'storeys' (engine/storeys.ts).`); wrong++ }
  const found = {}
  for (const { id, mb } of all) {
    const from = Date.now()
    // One that the lane starts with was measured then.
    if (later.includes(id)) await page.evaluate(id => { void window.kowloonAreas.build(id) }, id)
    const size = await page.waitForFunction(id => window.kowloonAreas.sizes[id], id, { timeout: 60000 }).then(found => found.jsonValue())
    found[id] = +size.toFixed(1)
    // A megabyte is allowed for the smallest ones.
    const fits = size <= limit && (write || size <= mb * 1.1 + 1)
    if (!fits) wrong++
    const took = ((Date.now() - from) / 1000).toFixed(1)
    console.log(`${fits ? 'ok   ' : 'WRONG'} ${id}: ${size.toFixed(1)} MB, stated ${mb}, limit ${limit}, built in ${took} s`)
    if (size > limit) console.error('  Split it into smaller areas.')
  }
  // Every place a link can start in: the areas there must fit together.
  const heavy = await page.evaluate(found => {
    const { all, starts, room } = window.kowloonAreas
    const needs = at => all.filter(area => area.away(at.x, at.z, at.y) <= 0).reduce((sum, area) => sum + found[area.id], 0)
    return starts.map(at => ({ key: at.key, mb: needs(at) })).filter(one => one.mb > room)
  }, found)
  for (const { key, mb } of heavy) console.error(`WRONG start=${key} needs ${mb} MB, room ${room}. Split its areas.`)
  wrong += heavy.length
  if (write) fs.writeFileSync('world/kowloon/area-sizes.json', JSON.stringify(found, null, 1) + '\n')
} finally {
  await browser.close()
  server.close()
}
if (wrong) process.exit(1)
console.log('Areas check passed.')
