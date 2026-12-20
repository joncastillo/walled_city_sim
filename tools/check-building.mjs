// Walks Mei's building on its own, without the game or a browser: in at the door, up every floor and back.
import { createServer } from 'vite'
import { readdirSync, readFileSync } from 'node:fs'

// The module stays isolated: the game imports its index only, and it uses only shared code.
const imports = file => [...readFileSync(file, 'utf8').matchAll(/from '(\.[^']+)'/g)].map(m => m[1])
for (const folder of ['apps', 'world', 'engine', 'components', 'materials', 'game'])
  for (const name of readdirSync(folder, { recursive: true })) {
    const file = (folder + '/' + name).replaceAll('\\', '/')
    if (!file.endsWith('.ts')) continue
    const own = file.startsWith('world/kowloon/mei-building/')
    for (const from of imports(file)) {
      if (!own && /mei-building\/.+/.test(from)) throw Error(file + ' reaches inside the building: ' + from)
      if (own && !from.startsWith('./') && !/^(\.\.\/)+(engine|components|materials)\//.test(from)) throw Error(file + ' leaves the module: ' + from)
    }
  }

const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
try {
  const plan = await server.ssrLoadModule('/world/kowloon/mei-building/plan.ts')
  const walk = await server.ssrLoadModule('/world/kowloon/mei-building/walk.ts')
  let x = -1.2, z = -3.6, y = 0
  function go(tx, tz) {
    const dx = (tx - x) / 100, dz = (tz - z) / 100
    for (let i = 0; i < 100; i++) {
      x += dx
      z += dz
      const h = walk.buildingElevation(x, z, y)
      if (!walk.buildingRoute(x, z, .21, y) || Math.abs(h - y) > .09 || walk.buildingCeiling(x, z, h) - h < 2.1)
        throw Error('Blocked at ' + [x, z, y, h].map(v => v.toFixed(2)))
      y = h
    }
  }
  const at = () => walk.buildingPlace(x, z, y)
  go(-2.2, -3.6)
  for (let n = 0; n < plan.top; n++) {
    go(-5.4, -3.6); go(-5.4, -2.7); go(-2.2, -2.7)
    if (Math.abs(y - plan.floorY(n + 1)) > .02) throw Error('Stair misses floor ' + (n + 1) + ': ' + y)
    go(-2.2, -.9); go(-7.5, -.9); go(-7.5, 2.4); go(-2.2, 2.4); go(-2.2, -.9); go(-2.2, -2.7)
    go(-2.2, -3.6)
  }
  if (at() !== 'Rooftop') throw Error('Roof: ' + at())
  for (let n = plan.top - 1; n >= 0; n--) { go(-2.2, -2.7); go(-5.4, -2.7); go(-5.4, -3.6); go(-2.2, -3.6) }
  go(-1.2, -3.6)
  if (Math.abs(y) > .02) throw Error('Return to the lane: ' + y)
  for (const room of plan.rooms) {
    x = -1.2; y = 0; z = (room.north + room.south) / 2
    go(room.west + .4, z)
    if (at() !== room.name) throw Error('Not inside ' + room.name + ': ' + at())
  }
  console.log('Building walk passed: street, ' + (plan.top - 1) + ' floors, roof and ' + plan.rooms.length + ' rooms.')
} finally {
  await server.close()
}
