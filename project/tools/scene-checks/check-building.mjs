// Walks Mei's building on its own, without the game or a browser: in at the door, up every floor and back.
import { posix } from 'node:path'
import { createServer } from 'vite'
import { readdirSync, readFileSync } from 'node:fs'

// The module stays isolated: the game imports its entry point and public site plan, and it uses only shared code.
const imports = file => [...readFileSync(file, 'utf8').matchAll(/from '(\.[^']+)'/g)].map(m => m[1])
for (const folder of ['../apps', 'apps', 'world', '../engine', 'engine', 'components', 'materials', 'game'])
  for (const name of readdirSync(folder, { recursive: true })) {
    const file = (folder + '/' + name).replaceAll('\\', '/')
    if (!file.endsWith('.ts')) continue
    const own = file.startsWith('world/kowloon/buildings/mei-building/')
    for (const from of imports(file)) {
      if (!own && /mei-building\/(?!site$).+/.test(from)) throw Error(file + ' reaches inside the building: ' + from)
      // A room knows only the shared room type.
      if (file.includes('/mei-building/rooms/') && !file.endsWith('/module.ts') && from !== '../module') throw Error(file + ' is not isolated: ' + from)
      const dependency = posix.join(posix.dirname(file), from)
      if (own && !dependency.startsWith('world/kowloon/buildings/mei-building/') && !/^(\.\.\/engine|components|materials)\//.test(dependency)) throw Error(file + ' leaves the module: ' + from)
    }
  }

// This checks layout data only. A reload from another worktree would reset
// the room layout in the middle of the walk.
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
})
try {
  const plan = await server.ssrLoadModule('/world/kowloon/buildings/mei-building/plan.ts')
  const walk = await server.ssrLoadModule('/world/kowloon/buildings/mei-building/walk.ts')
  const layout = await server.ssrLoadModule('/world/kowloon/buildings/mei-building/layout.ts')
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
      // Plain: across the empty floor, and into both toilets.
      layout.fitted.rooms = false
      go(-2.2, -2.7); go(-2.2, -1); go(-7.8, -1); go(-7.8, 2.6); go(-6.5, 2.6); go(-6.5, 0)
      for (const t of plan.toilets) {
        const tx = (t.west + t.east) / 2
        go(tx, 0); go(tx, t.north - .35); go(tx, t.south - .4); go(tx, t.north - .35); go(tx, 0)
      }
      go(-2.2, 0); go(-2.2, -2.7)
      layout.fitted.rooms = true
      if (typeof layout.uses[n] === 'string') {
        // One business has the floor: across it and into both toilets.
        const name = layout.uses[n] + ', ' + (n + 1) + ' / F'
        go(-2.2, 0); go(-6.5, 0)
        if (at() !== name) throw Error('Not in the ' + name + ': ' + at())
        for (const t of plan.toilets) {
          const tx = (t.west + t.east) / 2
          go(tx, 0); go(tx, t.north - .35); go(tx, t.south - .4); go(tx, t.north - .35); go(tx, 0)
        }
        if (layout.atticFrom.includes(n + 1)) {
          const l = layout.ladder, lx = (l.west + l.east) / 2, ux = plan.inner.west + 1.12
          go(-2.2, 0); go(ux, 0); go(ux, -2.1); go(lx, -2.1); go(lx, l.top - .15)
          if (Math.abs(y - plan.floorY(n + 2)) > .02) throw Error('Ladder misses the attic: ' + y)
          go(lx, -2.1); go(ux, -2.1); go(ux, 0)
        }
        go(-2.2, 0); go(-2.2, -2.7); go(-2.2, -3.6)
        continue
      }
      // From the landing into both homes, the corner behind the stair, and any ladder up to an attic.
      const rooms = layout.floorPlan(n + 1), [landing, front, side, alcove] = rooms
      const named = p => p.name + ', ' + (n + 1) + ' / F'
      const inside = p => { if (at() !== named(p)) throw Error('Not inside ' + named(p) + ': ' + at()) }
      const middle = p => { const a = layout.rect(p); return [(a.west + a.east) / 2, (a.north + a.south) / 2] }
      // Into a toilet through its door, from the middle of its room. The toilets are the building's: same place on
      // every floor, against the drain stack.
      const toilet = i => {
        const t = plan.toilets[i], tx = (t.west + t.east) / 2
        if (Math.abs(t.south - plan.inner.south) > .01 || Math.min(Math.abs(t.west - plan.stack.x), Math.abs(t.east - plan.stack.x)) > .1)
          throw Error('Toilet off the drain stack: ' + i)
        go(tx, t.north - .35); go(tx, t.south - .4); go(tx, t.north - .35)
      }
      const line = middle(landing)[1], door = layout.doorway(front), dx = (door.west + door.east) / 2
      go(-2.2, -2.7); go(-2.2, line)
      const barred = (tx, tz) => {
        const was = [x, z, y]
        try { go(tx, tz) } catch { [x, z, y] = was; return }
        throw Error('Walked through a shut door on floor ' + (n + 1))
      }
      go(dx, line)
      if (front.shut) barred(dx, middle(front)[1])
      else { go(dx, middle(front)[1]); inside(front); toilet(1); go(dx, middle(front)[1]); go(dx, line) }
      const way = layout.doorway(side), dz = (way.north + way.south) / 2, mx = middle(side)[0]
      go(-3, line); go(-3, dz)
      if (side.shut) barred(mx, dz)
      else {
        go(mx, dz); inside(side)
        if (side.name === 'Operating room') {
          // Follow the aisle east of the waiting chair to the toilet.
          const t = plan.toilets[0], aisle = (t.west + t.east) / 2 - .07
          go(aisle, dz); go(aisle, t.north - .35)
          toilet(0)
          go(aisle, t.north - .35); go(aisle, dz)
        } else toilet(0)
        go(mx, dz)
      }
      if (alcove.wall !== 'closed' && !side.shut) {
        const up = layout.doorway(alcove), ux = (up.west + up.east) / 2
        go(ux, dz); go(ux, -2.7); go(ux, -3.4)
        if (plan && layout.atticFrom.includes(n + 1)) {
          const l = layout.ladder, lx = (l.west + l.east) / 2
          go(ux, -2.1); go(lx, -2.1); go(lx, l.top - .15)
          if (Math.abs(y - plan.floorY(n + 2)) > .02) throw Error('Ladder misses the attic: ' + y)
          go(ux, l.top - .15)
          if (!at().toLowerCase().includes('attic')) throw Error('Not in the attic: ' + at())
          go(lx, l.top - .15); go(lx, -2.1); go(ux, -2.1)
        } else { inside(alcove); go(ux, -2.7) }
        go(ux, dz)
      }
      if (!side.shut) { go(mx, dz); go(-3, dz) }
      go(-3, line); go(-2.2, line); go(-2.2, -2.7)
    }
    go(-2.2, -3.6)
  }
  if (at() !== 'Rooftop') throw Error('Roof: ' + at())
  go(-2.2, -1); go(-7.8, -1); go(-7.8, 2.6); go(-2.2, 2.6); go(-2.2, -1); go(-2.2, -3.6)
  for (let n = plan.top - 1; n >= 0; n--) { go(-2.2, -2.7); go(-5.4, -2.7); go(-5.4, -3.6); go(-2.2, -3.6) }
  go(-1.2, -3.6)
  if (Math.abs(y) > .02) throw Error('Return to the lane: ' + y)
  // Into the salon by its door, past the chairs, then into the washroom and toilet behind it. The storage is shut.
  {
    const [placed] = layout.street, to = (lx, lz) => go(placed.x + lx, placed.z + lz)
    x = -1.2; y = 0; z = placed.z + .88
    to(3.5, .88); to(3.4, 1.75); to(2.775, 1.75)
    if (at() !== placed.room.name) throw Error('Not inside ' + placed.room.name + ': ' + at())
    to(1.075, 1.75); to(1.075, 4.3)
    const t = plan.toilets[1]
    go((t.west + t.east) / 2, t.south - .4)
  }
  console.log('Building walk passed: street, ' + (plan.top - 1) + ' floors, roof and ' + '2 homes a floor, ' + layout.atticFrom.length + ' attics, ' + layout.street.length + ' at street level.')
} finally {
  await server.close()
}
