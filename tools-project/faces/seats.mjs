// node tools-project/faces/seats.mjs tools-project/faces/seats-by-room.json
// Turns "room folder|kind|x|z": face id, in room coordinates, into the keys components/characters/faces/seats.json
// holds: the same person as the building places them.
import fs from 'node:fs'
import { createServer } from 'vite'
const rooms = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))
const server = await createServer({ logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } })
try {
  const layout = await server.ssrLoadModule('/world/kowloon/buildings/mei-building/layout.ts')
  const { floorY } = await server.ssrLoadModule('/world/kowloon/buildings/mei-building/plan.ts')
  const base = 'world/kowloon/buildings/mei-building/rooms/'
  const folders = {}
  for (const folder of new Set(Object.keys(rooms).map(key => key.split('|')[0])))
    for (const value of Object.values(await server.ssrLoadModule('/' + base + folder + '/index.ts')))
      if (value?.items) folders[value.name] = folder
  const seats = {}, found = new Set()
  for (let floor = 1; floor <= layout.uses.length; floor++) {
    const items = layout.furniture(floor)
    for (const placed of layout.floorPlan(floor)) {
      const folder = folders[placed.name]
      if (!folder) continue
      for (const [key, id] of Object.entries(rooms)) {
        const [room, kind, x, z] = key.split('|')
        if (room !== folder) continue
        const at = [placed.x + Number(x), placed.z + Number(z)]
        if (!items.some(item => item[0] === kind && Math.abs(item[1] - at[0]) < 1e-6 && Math.abs(item[2] - at[1]) < 1e-6)) continue
        seats[`${kind}@${at[0].toFixed(2)},${at[1].toFixed(2)}@${Math.round(floorY(floor))}`] = id
        found.add(id)
      }
    }
  }
  fs.writeFileSync('components/characters/faces/seats.json', JSON.stringify(seats, null, 1) + '\n')
  console.log('seats', Object.keys(seats).length, 'missing', Object.values(rooms).filter(id => !found.has(id)))
} finally {
  await server.close()
}
