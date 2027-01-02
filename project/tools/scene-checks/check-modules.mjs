// Fast checks for the playable map. No browser or database connection required.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { posix } from 'node:path'
import ts from 'typescript'
import { createServer } from 'vite'

const world = 'world/kowloon/'
const read = file => readFileSync(file, 'utf8')
const shop = /^world\/kowloon\/shops\/([^/]+)(?:\/(.*))?$/
const building = /^world\/kowloon\/buildings\/([^/]+)(?:\/(.*))?$/
const room = /^world\/kowloon\/buildings\/([^/]+)\/(?:apartment\/)?rooms\/([^/]+)/
const allowed = new Set(['index', 'site', 'plan'])
function boundary(file, dependency) {
  const sourceShop = shop.exec(file)?.[1], destShop = shop.exec(dependency)
  const sourceBuilding = building.exec(file)?.[1], destBuilding = building.exec(dependency)
  const here = room.exec(file), there = room.exec(dependency)
  if (sourceShop) {
    if (destBuilding || /^world\/kowloon\/(ground|north-block|navigation|starts|locations)(\/|$)/.test(dependency)) return false
    if (destShop && destShop[1] !== sourceShop && destShop[1] !== 'shared') return false
  }
  if (sourceBuilding && (destShop || dependency.startsWith(world + 'ground/'))) return false
  if (destBuilding && sourceBuilding !== destBuilding[1]) {
    if (sourceBuilding || destBuilding[2] && !['index', 'site'].includes(destBuilding[2])) return false
  }
  if (destShop && !sourceShop && destShop[1] !== 'shared' && destShop[2] && !allowed.has(destShop[2])) return false
  if (here && there && here[2] !== there[2] && there[2] !== 'module') return false
  if (here && /\/(walk|build|visibility|navigation)$/.test(dependency)) return false
  return true
}

const dirs = ['../apps', 'apps', 'world', '../engine', 'engine', 'components', 'materials', 'game']
for (const dir of dirs) for (const path of readdirSync(dir, { recursive: true })) {
  if (!path.endsWith('.ts')) continue
  const file = dir + '/' + path.replaceAll('\\', '/')
  for (const { fileName } of ts.preProcessFile(read(file), true, true).importedFiles) {
    if (!/^[./]/.test(fileName)) continue
    const target = fileName.split('?')[0].replace(/\.ts$/, '')
    const dependency = target.startsWith('/') ? target.slice(1) : posix.join(posix.dirname(file), target)
    assert(boundary(file, dependency), file + ' reaches into ' + dependency)
  }
}

// Every engine file has a line in the engine's list, so a new one is not left out of the documents.
const engineList = read('../engine/README.md')
for (const name of readdirSync('../engine')) if (name.endsWith('.ts'))
  assert(engineList.includes(name), 'engine/' + name + ' is not in engine/README.md. Add a line there that says what it is for.')

const shops = readdirSync(world + 'shops').filter(name => name !== 'shared')
for (const name of shops) assert(existsSync(world + 'shops/' + name + '/index.ts'), 'Shop needs an entry point ' + name)
const server = await createServer({ configFile: false, appType: 'custom', logLevel: 'error',
  server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } })
const load = name => server.ssrLoadModule('/' + world + name + '.ts')
try {
  const { defineSites } = await server.ssrLoadModule('../engine/sites.ts')
  const wing = await load('buildings/kwong-wing/site')
  const mei = await load('buildings/mei-building/site')
  const a = { id: 'wing', lotId: '3-1', lot: wing.lot }, b = { id: 'mei', lotId: '3A-4A', lot: mei.lot }
  defineSites([a,b])
  for (const conflict of [{ id: a.id }, { lotId: a.lotId }, { lot: a.lot }])
    assert.throws(() => defineSites([a,{ ...b, ...conflict }]), /Conflicting/)
  const { locations, addresses } = await load('locations')
  const { starts, startAt } = await load('starts')
  for (const { key } of locations) {
    assert(Object.hasOwn(starts, key) || addresses.has(key), 'Unbound location ' + key)
    const { x, y = 0, z, yaw } = startAt(key)
    assert([x,y,z,yaw].every(Number.isFinite), 'Invalid start ' + key)
  }
  const { wingRoute } = await load('buildings/kwong-wing/walk')
  assert.equal(wing.openFlat(0, 1), false)
  assert.equal(wing.openFlat(wing.top, 1), false)
  for (let n = 1; n < wing.top; n++) {
    assert.equal(wing.floors[n].length, wing.bays.length)
    for (const bay of wing.bays.keys()) {
      const key = 'wing' + n + 'ABC'[bay]
      assert.equal(wing.openFlat(n, bay), true, key + ' entrance')
      for (let step = 0; step <= 20; step++)
        assert.ok(wingRoute(-8.4 + step * .1, wing.doorZ(bay), .21, wing.floorY(n)), key + ' threshold')
      for (const slot of ['', 'Kitchen', 'Toilet']) {
        const pos = addresses.get(key + slot)
        assert.equal(pos?.y, wing.floorY(n), key + slot)
        assert.equal(wing.wingRooms.find(room => room.key === key + slot)?.door, false, key + slot)
        if (slot) assert.notDeepEqual(pos, addresses.get(key))
      }
    }
  }
  // A loaded pack skips the builder that registers apartment blockers. The packed
  // footprints must restore the partition and furniture before the walk starts.
  const originalSolids = JSON.stringify(wing.wingSolids)
  const packed = JSON.parse(originalSolids)
  const layout = await load('buildings/kwong-wing/plan')
  const wall = { x: layout.toiletEnd, z: wing.bays[0][0] + .8 }
  const furniture = { x: -4, z: wing.bays[1][0] + 1.3 }
  const floor = 2, height = wing.floorY(floor)
  for (const { x, z } of [wall, furniture]) assert(wingRoute(x, z, .21, height), 'Probe starts on a free part of the flat')
  packed[floor].push([wall.x - .03, wall.x + .03, wall.z - .5, wall.z + .5],
    [furniture.x - .32, furniture.x + .32, furniture.z - .3, furniture.z + .3])
  wing.loadWingSolids(JSON.parse(JSON.stringify(packed)))
  for (const { x, z } of [wall, furniture]) assert(!wingRoute(x, z, .21, height), 'Packed footprint blocks walking')
  assert(wingRoute(layout.corridor, wing.doorZ(0), .21, height), 'Packed footprints leave the doorway open')
  wing.loadWingSolids(JSON.parse(originalSolids))
  const { businesses, letShops, roadsideAt } = await load('ground/tung-tau-tsuen/shops/plan')
  const { gate } = await load('ground/tung-tau-tsuen/approach/plan')
  for (const s of businesses) {
    assert.equal(startAt(s.id).x, gate.x + s.x)
    assert.deepEqual(startAt(s.id + 'Inside'), startAt('northShop' + s.bay))
  }
  const clinic = businesses.find(s => s.id === 'clinic'), herbs = businesses.find(s => s.id === 'herbs')
  const swapped = letShops([[herbs.bay, clinic], [clinic.bay, herbs]])
  assert.equal(swapped[0].x, herbs.x)
  assert.equal(roadsideAt(herbs.x + .61, 1, .21), true)
  assert.equal(roadsideAt(herbs.x + .61, 1, .21, swapped), false)
  assert.equal(roadsideAt(clinic.x + .61, 1, .21, swapped), true)
  for (const row of [[[1,clinic],[1,herbs]], [[1,clinic],[2,clinic]], [[5,clinic]], [[-1,herbs]]])
    assert.throws(() => letShops(row), /Unavailable/)
  console.log('Module checks passed for ' + shops.length + ' shops, ' + wing.floors.flat().length +
    ' Kwong Wing flats and ' + locations.length + ' playable locations.')
} finally {
  await server.close()
}
