// From project/, run node tools/faces/seats.mjs [--check].
// Portraits travel with their residents. Keep the coordinate lists for
// older room records and capture tools that still look up a seat.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createServer } from 'vite'

const check = process.argv.includes('--check')
function save(file, data) {
  if (check) assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')), data, file + ' is out of date')
  else fs.writeFileSync(file, JSON.stringify(data, null, 1) + '\n')
}

const server = await createServer({
  configFile: false, logLevel: 'error', optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, ws: false, watch: null },
})
try {
  const base = 'world/kowloon/buildings/mei-building/'
  const { furniture, uses } = await server.ssrLoadModule('/' + base + 'layout.ts')
  const { floorY } = await server.ssrLoadModule('/' + base + 'plan.ts')
  const rooms = {}, seats = {}, residents = new Set(), placed = new Set()
  for (const folder of fs.readdirSync(base + 'rooms').sort()) {
    const file = base + 'rooms/' + folder + '/index.ts'
    if (!fs.existsSync(file)) continue
    const module = await server.ssrLoadModule('/' + file)
    for (const room of Object.values(module)) for (const item of room?.items ?? []) {
      const [name, x, z, , , , , look, id] = item
      if (!id) continue
      const key = [folder, look ?? name, x, z].join('|')
      assert(!rooms[key] && !residents.has(id), 'Duplicate resident or seat ' + key)
      for (const suffix of ['.webp', '.bin']) {
        const file = 'components/characters/faces/face-' + id + suffix
        assert(fs.existsSync(file), 'Missing ' + file)
      }
      rooms[key] = id
      residents.add(id)
    }
  }
  for (let floor = 1; floor <= uses.length; floor++) {
    for (const [name, x, z, , , , , look, id] of furniture(floor)) {
      if (!id) continue
      const key = (look ?? name) + '@' + x.toFixed(2) + ',' + z.toFixed(2) + '@' + Math.round(floorY(floor))
      assert(!seats[key] && !placed.has(id), 'Repeated resident or placement ' + key)
      seats[key] = id
      placed.add(id)
    }
  }
  assert(placed.size, 'No residents found')
  assert.deepEqual(placed, residents, 'A resident went missing while placing rooms')
  save('tools/faces/seats-by-room.json', rooms)
  save('components/characters/faces/seats.json', seats)
  console.log(placed.size, 'residents in the building')
} finally {
  await server.close()
}
