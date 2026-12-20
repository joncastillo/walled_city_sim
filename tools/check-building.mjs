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
      // A room knows only the shared room type.
      if (file.includes('/mei-building/rooms/') && !file.endsWith('/module.ts') && from !== '../module') throw Error(file + ' is not isolated: ' + from)
      if (own && !from.startsWith('./') && from !== '../module' && !/^(\.\.\/)+(engine|components|materials)\//.test(from)) throw Error(file + ' leaves the module: ' + from)
    }
  }

const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
try {
  const plan = await server.ssrLoadModule('/world/kowloon/mei-building/plan.ts')
  const walk = await server.ssrLoadModule('/world/kowloon/mei-building/walk.ts')
  const layout = await server.ssrLoadModule('/world/kowloon/mei-building/layout.ts')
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
    if (n + 1 < plan.top) {
      // Out to the corridor and into every room.
      const hall = layout.rect(layout.upper[0]), line = (hall.north + hall.south) / 2
      go(-2.2, -2.7); go(-2.2, line)
      for (const placed of layout.upper) {
        if (!placed.room.door) continue
        const door = layout.doorway(placed), room = layout.rect(placed), dx = (door.west + door.east) / 2
        const dz = (room.north + room.south) / 2
        go(dx, line); go(dx, dz)
        if (at() !== layout.nameOf(placed, n + 1) + ', ' + (n + 1) + ' / F') throw Error('Not inside ' + placed.room.name + ': ' + at())
        go(dx, line)
      }
      go(-2.2, line); go(-2.2, -2.7)
    }
    go(-2.2, -3.6)
  }
  if (at() !== 'Rooftop') throw Error('Roof: ' + at())
  go(-2.2, -1); go(-7.8, -1); go(-7.8, 2.6); go(-2.2, 2.6); go(-2.2, -1); go(-2.2, -3.6)
  for (let n = plan.top - 1; n >= 0; n--) { go(-2.2, -2.7); go(-5.4, -2.7); go(-5.4, -3.6); go(-2.2, -3.6) }
  go(-1.2, -3.6)
  if (Math.abs(y) > .02) throw Error('Return to the lane: ' + y)
  for (const placed of layout.street) {
    const room = layout.rect(placed)
    x = -1.2; y = 0; z = (room.north + room.south) / 2
    go(room.west + .4, z)
    if (at() !== placed.room.name) throw Error('Not inside ' + placed.room.name + ': ' + at())
  }
  console.log('Building walk passed: street, ' + (plan.top - 1) + ' floors, roof and ' + layout.upper.length + ' modules a floor, ' + layout.street.length + ' at street level.')
} finally {
  await server.close()
}
