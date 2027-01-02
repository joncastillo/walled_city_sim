import { readFileSync, writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { placementRooms } from '../placement/placement_rooms.mjs'

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { against: { type: 'string' }, expect: { type: 'string' }, out: { type: 'string' }, list: { type: 'boolean' } },
})
const plans = await placementRooms()
if (values.list) {
  for (const room of plans) console.log(room.id, room.name)
  process.exit(0)
}
if (!positionals.length) throw Error('Supply room IDs, or pass --list to see the available rooms.')
const rooms = [...new Set(positionals)].map(id => {
  const planned = plans.find(room => room.id === id)
  if (!planned) throw Error('Unknown room ' + id)
  return planned
})
const baseline = values.against ? JSON.parse(readFileSync(values.against, 'utf8')) : undefined
const expected = values.expect ? JSON.parse(readFileSync(values.expect, 'utf8')) : {}
for (const [id, names] of Object.entries(expected)) {
  if (!rooms.some(room => room.id === id) || !Array.isArray(names) || names.some(name => typeof name !== 'string' || !name))
    throw Error('Invalid expected object list for ' + id)
}
if (baseline) for (const room of rooms) {
  if (!baseline.some(previous => previous.id === room.id)) throw Error('The baseline has no room ' + room.id)
}

const server = await createServer({ server: { host: '127.0.0.1', port: 0, watch: null, hmr: false }, logLevel: 'error' })
let browser
try {
  await server.listen()
  const options = process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: 'chrome' }
  browser = await chromium.launch(options)
  const page = await browser.newPage({ viewport: { width: 640, height: 400 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', entry => {
    if (entry.text().startsWith('Overlapping ')) console.warn(entry.text())
  })
  await page.addInitScript(() => {
    window.__inspectRoomGeometry = buildings => { window.__roomBuildings = buildings }
  })
  const url = new URL('/?area=lane&studyCapture=1&merge=late&story=off', server.resolvedUrls.local[0])
  await page.goto(url.href, { waitUntil: 'commit', timeout: 150000 })
  await page.waitForFunction(() => window.__roomBuildings, null, { timeout: 360000 }).catch(error => {
    throw Error(errors.join('\n') || error.message)
  })
  const results = await page.evaluate(async ({ rooms, expected }) => {
    const { inspectRooms } = await import('/tools/room-geometry.ts')
    return inspectRooms(rooms, window.__roomBuildings, expected)
  }, { rooms, expected })
  if (values.out) writeFileSync(values.out, JSON.stringify(results, null, 2))
  for (const room of results) {
    const previous = baseline?.find(one => one.id === room.id)
    const seen = new Set(previous?.objects)
    const changed = previous ? room.objects.filter(object => !seen.has(object)).length : undefined
    const oldContacts = new Set(previous?.contacts.map(({ object, wall }) => JSON.stringify([object, wall])))
    const contacts = room.contacts.filter(({ object, wall }) => !oldContacts.has(JSON.stringify([object, wall])))
    const changes = changed === undefined ? '' : ' (' + changed + ' new or moved)'
    console.log(room.id + ' - ' + room.objects.length + ' named placements, ' + room.seams + ' overlaps' + changes)
    for (const issue of room.issues) console.error(room.id + ': ' + issue)
    for (const hit of contacts) console.warn(room.id + ': ' + (hit.exactBox ? 'Wall intersection' : 'Possible wall intersection')
      + ' - ' + hit.object + ' cuts ' + hit.wall)
    if (room.issues.length || room.seams || (previous && contacts.some(hit => hit.exactBox))) process.exitCode = 1
  }
} finally {
  await browser?.close()
  await server.close()
}
