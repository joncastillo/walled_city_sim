// node tools/placement/placement_rooms.mjs rooms.json : the box of every home and flat.
import { createServer } from 'vite'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

export async function placementRooms() {
  const server = await createServer({
    configFile: false, server: { middlewareMode: true, hmr: false, watch: null },
    appType: 'custom', optimizeDeps: { noDiscovery: true }, logLevel: 'error',
  })
  try {
    const mei = await server.ssrLoadModule('/world/kowloon/buildings/mei-building/plan.ts')
    const lay = await server.ssrLoadModule('/world/kowloon/buildings/mei-building/layout.ts')
    const wing = await server.ssrLoadModule('/world/kowloon/buildings/kwong-wing/plan.ts')
    const slug = s => s.toLowerCase().replaceAll("'", '').replace(/[^a-z0-9]+/g, '-')
    const rooms = []
    for (let n = 1; n < mei.top; n++) for (const p of lay.floorPlan(n)) {
      if (p.name === 'Landing' || (p.room.name === 'Alcove' && p.name !== "Mei's attic" && p.name !== 'Attic')) continue
      const r = lay.rect(p)
      if (p.room.name === 'Whole floor') r.north = p.z
      rooms.push({
        id: 'b1-' + n + 'f-' + slug(p.name), building: 'meis-building', floor: n, name: p.name,
        y: mei.floorY(n), ceiling: mei.floorY(n + 1), ...r,
      })
    }
    for (let n = 1; n < wing.top; n++) wing.bays.forEach(([north, south], bay) => rooms.push({
      id: 'kw-' + n + 'f-' + (bay + 1), building: 'kwong-wing', floor: n,
      name: n + '/F flat ' + (bay + 1) + ' ' + wing.floors[n][bay], kind: wing.floors[n][bay],
      y: wing.floorY(n), ceiling: wing.floorY(n + 1), west: wing.corridor, east: wing.lot.east, north, south,
    }))
    return rooms
  } finally {
    await server.close()
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rooms = await placementRooms()
  writeFileSync(process.argv[2], JSON.stringify(rooms, null, 1))
  console.log(rooms.length)
}
