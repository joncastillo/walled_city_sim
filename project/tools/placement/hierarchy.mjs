// Planned owners for Mei's building and the city. Include them in a complete harvest.
// For just the survey use tools/city/owners.mjs and hierarchy extend.
import { createServer } from 'vite'
import { owners } from '../city/owners.mjs'

const scene = process.argv[2]
if (!scene) throw Error('hierarchy.mjs SCENE')
const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true }, logLevel: 'error' })
const base = '/world/kowloon/buildings/mei-building/'
const plan = await server.ssrLoadModule(base + 'plan.ts')
const layout = await server.ssrLoadModule(base + 'layout.ts')
const { rationedFrom } = await server.ssrLoadModule('/components/plumbing/wet-kit/index.ts')

const nodes = new Map()
const slug = s => s.toLowerCase().replaceAll("'", '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const module = 'world/kowloon/buildings/mei-building/'
function add(parent, key, kind, name, more = {}) {
  let id = parent ? parent + '/' + key : scene + '/' + key
  for (let i = 2; nodes.has(id) && !['building', 'apartment', 'common'].includes(kind); i++) id = (parent ? parent + '/' : scene + '/') + key + '-' + i
  if (!nodes.has(id)) nodes.set(id, { id, parent: parent ?? null, kind, name, module: module + 'build.ts', ...more })
  return id
}

const building = add(null, 'meis-building', 'building', "Mei's building")
add(building, 'ground', 'ground', 'Ground slab at street level', { level: 0 })
for (const side of ['north', 'east', 'south', 'west']) add(building, 'outside-' + side, 'wall', 'Outside ' + side + ' face')
const roof = add(building, 'roof', 'roof', 'Roof floor', { level: plan.top })
for (const [key, name] of [['parapet', 'Roof parapet'], ['stair-head', 'Stair head'], ['aerials', 'Aerials and washing lines'], ['mast', 'Lashed mast'], ['pigeon-loft', 'Pigeon loft']]) add(roof, key, 'fixture', name, { level: plan.top })
add(building, 'drain-stack', 'fixture', 'Drain stack')
const stair = add(building, 'stair', 'common', 'Common stair')
for (let n = 0; n < plan.top; n++) add(stair, (n || 'g') + 'f-flight', 'fixture', 'Stair flight, rail and treads from ' + (n || 'G') + '/F', { level: n })

const rect = p => ({ west: p.x, east: p.x + p.room.width, north: p.z, south: p.z + p.room.depth })
const away = (r, x, z) => Math.hypot(Math.max(r.west - x, 0, x - r.east), Math.max(r.north - z, 0, z - r.south))
const gap = (r, side, x, z) => ({ n: z - r.north, s: r.south - z, w: x - r.west, e: r.east - x })[side]
const sides = { n: 'north', s: 'south', w: 'west', e: 'east' }

function room(owner, level, key, name, r) {
  const id = add(owner, key, 'room', name, { level })
  add(id, 'floor', 'floor', name + ': floor', { level })
  add(id, 'ceiling', 'ceiling', name + ': ceiling', { level })
  const walls = {}
  for (const side of Object.values(sides)) walls[side] = add(id, side, 'wall', name + ': ' + side + ' wall', { level })
  return { id, walls, level, name, r, rect: r }
}

function floor(level) {
  const tag = (level || 'g') + 'f'
  const placed = level ? layout.floorPlan(level) : layout.street
  const rooms = []
  // The home whose ceiling is cut for a ladder owns the attic above it.
  const below = layout.atticFrom.includes(level - 1) ? layout.floorPlan(level - 1).find(p => p.room.name === 'Side home').name : null
  for (const p of placed) {
    const corner = p.room.name === 'Alcove', landing = p.room.name === 'Landing'
    const attic = corner && p.wall === 'closed'
    const home = attic ? below : p.name
    const owner = landing ? add(stair, tag + '-landing', 'room', tag.toUpperCase() + ' landing', { level })
      : add(building, slug(attic || /home|flat|room/i.test(home) || !level ? home : home), 'apartment', home, { module: module + 'layout.ts' })
    if (landing) { add(owner, 'floor', 'floor', tag + ' landing floor', { level }); continue }
    const part = attic ? 'attic' : corner ? 'corner' : 'main'
    const made = room(owner, level, tag + '-' + part, home + (attic ? ': attic' : corner ? ': corner behind the stair' : ': room'), rect(p))
    rooms.push(made)
    for (const w of p.room.windows) add(made.walls[w.side], 'window', 'fixture', made.name + ': ' + w.side + ' window and bars', { level })
    if (p.wall === 'door') add(made.walls[p.room.door.side], 'door', 'fixture', made.name + ': ' + p.room.door.side + ' door', { level })
    if (layout.atticFrom.includes(level) && corner) add(made.id, 'ladder', 'fixture', made.name + ': ladder to the attic', { level })
  }
  const inside = (x, z) => rooms.reduce((best, m) => away(m.rect, x, z) < away(best.rect, x, z) ? m : best)
  // Toilets sit inside a room's footprint: two upstairs, the shop's one at street level.
  for (const [i, t] of plan.toilets.entries()) {
    if (!level && i !== 1) continue
    const host = inside((t.west + t.east) / 2, (t.north + t.south) / 2)
    const owner = host.id.split('/').slice(0, -1).join('/')
    const wc = room(owner, level, tag + '-toilet', host.name.split(':')[0] + ': toilet', t)
    const part = (parent, key, name) => add(parent, key, 'fixture', wc.name + ': ' + name, { level })
    part(wc.id, 'pan', 'pan and cistern')
    part(wc.id, 'drain', 'waste pipe to the stack')
    part(wc.walls.south, 'vent', 'small window')
    if (level) {
      part(wc.walls.north, 'door', 'door')
      part(wc.walls.east, 'sink', 'wall basin')
      part(wc.walls.east, 'shower', 'shower')
      if (level >= rationedFrom || (level + i) % 3) part(wc.id, 'bucket', 'water bucket and scoop')
    }
  }
  if (!level) return
  for (const [kind, x, z, side] of layout.furniture(level)) {
    const host = inside(x, z)
    const parent = gap(host.r, side, x, z) < .35 ? host.walls[sides[side]] : host.id
    add(parent, kind, kind === 'mei-mum' || /^sitter|^cook$|stand$/.test(kind) && kind !== 'mei-tvstand' ? 'person' : 'object',
      host.name + ': ' + kind.replace(/^mei-/, '').replaceAll('-', ' '), { level, module: 'world/kowloon/interiors/furnishing.ts#' + kind })
  }
}

for (let n = 0; n < plan.top; n++) floor(n)
await server.close()
if (scene === 'lane-20261220') for (const row of owners(scene)) nodes.set(row.id, row)
console.log(JSON.stringify([...nodes.values()], null, 1))
