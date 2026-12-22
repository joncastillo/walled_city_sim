// Prints the whole ownership tree of a scene: the planned tree for Mei's building plus every mesh the game draws.
// node tools-project/harvest.mjs SCENE URL > nodes.json
// URL is a local dev server. SCENE is lane-20261220 (the playable lane) or north-block.
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { createServer } from 'vite'

const [scene, origin] = process.argv.slice(2)
const block = scene === 'north-block'
const url = new URL('/', origin)
if (!['localhost', '127.0.0.1'].includes(url.hostname)) throw Error('Use a local server')
url.search = new URLSearchParams({ time: 'day', textures: 'high', story: 'off', studyCapture: '1', ...(block ? { preview: 'block', view: 'road' } : { area: 'lane' }) })

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: 'chrome' })
let found
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 240 } })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.addInitScript(() => {
    window.__noBake = true
    const generic = /(furnishing|old-home|\/kit|\/wares|\/mesh)\.ts$/
    window.__watch = proto => {
      const add = proto.add
      proto.add = function (...objects) {
        const files = (new Error().stack.match(/\/(world|components|apps-project)\/[^\s?:)]+\.ts/g) || []).map(f => f.slice(1))
        const from = files.find(f => f.startsWith('world/') && !generic.test(f)) || files.find(f => f.startsWith('components/'))
        for (const o of objects) if (from && o?.userData) o.userData.from = from
        return add.apply(this, objects)
      }
    }
  })
  await page.goto(url.href, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.renderStudy !== undefined, null, { timeout: 600000 })
  if (errors.length) throw Error(errors[0])
  found = await page.evaluate(() => {
    const root = window.sceneEntities('scene').next().value.node
    root.updateMatrixWorld(true)
    const out = []
    root.traverse(o => {
      if (!o.isMesh && !o.isSprite && !o.isPoints && !o.isLine) return
      const chain = []
      let from, live, apartment, slot
      for (let p = o; p && p !== root; p = p.parent) {
        from ||= p.userData.from
        apartment ||= p.userData.apartment
        slot ||= p.userData.room
        const e = p.userData.entity, name = p.userData.doc || e?.name || (p.userData.live && p.name)
        if (p.userData.live) live = { id: p.uuid, name: name || 'person', kind: e?.kind === 'animal' || e?.kind === 'person' ? e.kind : 'object' }
        if (name) chain.unshift({ id: p.uuid, name, single: p === o })
      }
      o.geometry?.computeBoundingBox()
      const b = o.geometry?.boundingBox?.clone().applyMatrix4(o.matrixWorld)
      const c = b ? [(b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2] : [o.matrixWorld.elements[12], o.matrixWorld.elements[13], o.matrixWorld.elements[14]]
      out.push({ at: c.map(n => Math.round(n * 100) / 100), from: from || 'apps-project/explore.ts', chain, live, apartment, slot })
    })
    return out
  })
} finally {
  await browser.close()
}

const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true }, logLevel: 'error' })
const mei = await server.ssrLoadModule('/world/kowloon/buildings/mei-building/plan.ts')
const wing = await server.ssrLoadModule('/world/kowloon/buildings/kwong-wing/plan.ts')
await server.close()

const nodes = new Map()
const project = block ? [] : JSON.parse(execFileSync('node', ['tools-project/hierarchy.mjs', scene], { maxBuffer: 1e8 }))
for (const n of project) nodes.set(n.id, n)
const slug = s => String(s).toLowerCase().replaceAll("'", '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const words = s => String(s).replaceAll(/[-_]+/g, ' ')
function node(parent, key, kind, name, more = {}) {
  const id = (parent ?? scene) + '/' + key
  if (!nodes.has(id)) nodes.set(id, { id, parent, kind, name, ...more })
  return id
}
const within = (lot, [x, , z]) => x > lot.west - .2 && x < lot.east + .05 && z > lot.north - .1 && z < lot.south + .1
const levelOf = (floorY, top, y) => { let n = 0; while (n < top && y >= floorY(n + 1) - .2) n++; return n }

function wingPlace(at, owner, slot) {
  const building = node(null, 'kwong-wing', 'building', 'Kwong Wing', { module: 'world/kowloon/buildings/kwong-wing/build.ts' })
  const [x, y, z] = at
  // A hanging fitting can cross the floor or party wall. Prefer its owning
  // module over the bounding box. Keep the original living room IDs.
  const address = owner?.split('/')
  const level = address ? Number(address[1]) : levelOf(wing.floorY, wing.top, y)
  const bay = address ? Number(address[2]) - 1 : wing.bays.findIndex(([a, b]) => z >= a && z < b)
  if (level === wing.top) return node(building, 'roof', 'roof', 'Kwong Wing roof', { level })
  if (level === 0) return node(building, 'ground-floor', 'common', 'Kwong Wing ground floor and street door', { level })
  if (bay < 0 || (!owner && x < wing.corridor)) return node(building, level + 'f-common', 'common', level + '/F corridor, stair and toilets', { level })
  const kind = wing.floors[level]?.[bay] ?? 'flat'
  const home = node(building, level + 'f-bay' + (bay + 1) + '-' + kind, 'apartment', level + '/F ' + kind + ' flat ' + (bay + 1), { level, module: 'world/kowloon/buildings/kwong-wing/apartment/layouts/' + kind + '/index.ts' })
  const base = 'world/kowloon/buildings/kwong-wing/apartment/rooms/'
  const room = node(home, 'room', 'room', level + '/F flat ' + (bay + 1) + ' room', { level, module: base + 'living/index.ts' })
  if (slot === 'kitchen' || slot === 'toilet')
    return node(home, slot, 'room', level + '/F flat ' + (bay + 1) + ' ' + slot, { level, module: base + slot + '/index.ts' })
  if (slot === 'living') return room
  const floor = node(room, 'floor', 'floor', 'Floor', { level }), ceiling = node(room, 'ceiling', 'ceiling', 'Ceiling', { level })
  const walls = Object.fromEntries(['north', 'south', 'east', 'west'].map(s => [s, node(room, s, 'wall', s + ' wall', { level })]))
  const rise = y - wing.floorY(level), [north, south] = wing.bays[bay]
  if (rise < .04) return floor
  if (rise > 2.45) return ceiling
  const gaps = { north: z - north, south: south - z, east: wing.lot.east - x, west: x - wing.corridor }
  const [side, gap] = Object.entries(gaps).sort((a, b) => a[1] - b[1])[0]
  return gap < .2 ? walls[side] : room
}

// Which area of the scene a module's mesh belongs to.
function place(mesh) {
  const { from, at } = mesh
  const stem = from.split('/').at(-1) === 'index.ts' ? from.split('/').at(-2) : from.split('/').at(-1).slice(0, -3)
  if (!block) {
    const salon = /salon|hairdresser/.test(from)
    if (within(mei.lot, at) || salon && at[2] > mei.lot.north && at[2] < mei.lot.south && at[0] < -.9) {
      if (salon) return { at: scene + '/meis-building/salon' }
      // The planned tree already lists what the building and its rooms hold. Keep the drawn pieces beside it.
      return { at: node(scene + '/meis-building', 'drawn-' + levelOf(mei.floorY, mei.top, at[1]) + 'f', 'common', 'Pieces as drawn, level ' + levelOf(mei.floorY, mei.top, at[1]), { level: levelOf(mei.floorY, mei.top, at[1]) }) }
    }
    if (mesh.apartment || within(wing.lot, at)) return { at: wingPlace(at, mesh.apartment, mesh.slot) }
  }
  if (!block && /south\/frontage\/block/.test(from)) return { at: node(null, 'south-block', 'building', 'South block', { module: from }) }
  const area = block ? ['north-block', 'North block']
    : /noodle|factory|flour/.test(from) ? ['noodle-workshop', 'Kwong Ming noodle workshop']
    : /tung-tau-tsuen|\/shops\/(grocer|clinic|herbalist)\//.test(from) ? ['tung-tau-tsuen', 'Tung Tau Tsuen Road and approach']
    : /south\/walk|\/shops\/(bicycle|dentist|wah-sing|roast-pork|sundries)\//.test(from) ? ['south-street', 'South Street and passage']
    : /north-block/.test(from) ? ['north-block-views', 'North block seen from the lane']
    : /upper\//.test(from) ? ['upper-floors', 'Upper floors over the lane']
    : /distant|massing|surroundings|sky/.test(from) ? ['skyline', 'Surroundings and skyline']
    : /components\/characters/.test(from) ? ['cast', 'People']
    : ['kwong-ming-street', 'Kwong Ming Street lane']
  const top = node(null, area[0], 'area', area[1])
  return { at: node(top, slug(stem), 'area', words(stem), { module: from }) }
}

const kindOf = name => /ground|pavement|road$|floor/.test(name) ? 'ground' : /roof/.test(name) ? 'roof' : /wall/.test(name) ? 'wall' : 'object'
const made = new Map(), counts = new Map()
for (const mesh of found) {
  let parent = place(mesh).at
  if (mesh.live) {
    if (!made.has(mesh.live.id)) made.set(mesh.live.id, unique(parent, slug(mesh.live.name), mesh.live.kind, mesh.live.name, mesh.from))
    continue
  }
  if (!mesh.chain.length) { tally(node(parent, 'unnamed', 'object', 'Unnamed parts', { module: mesh.from })); continue }
  for (const tag of mesh.chain) {
    // A tagged group is one thing. Loose meshes sharing a tag in one place are one set of parts.
    if (tag.single) parent = tally(node(parent, slug(tag.name), kindOf(tag.name), words(tag.name), { module: mesh.from }))
    else {
      if (!made.has(tag.id)) made.set(tag.id, unique(parent, slug(tag.name), /^South block .* flat$/.test(tag.name) ? 'apartment' : kindOf(tag.name), words(tag.name), mesh.from))
      parent = made.get(tag.id)
    }
  }
  if (!mesh.chain.at(-1).single) tally(parent)
}
function unique(parent, key, kind, name, module) {
  let i = 1
  while (nodes.has(parent + '/' + key + '-' + i)) i++
  return node(parent, key + '-' + i, kind, name, { module })
}
function tally(id) { counts.set(id, (counts.get(id) || 0) + 1); return id }
for (const [id, n] of counts) if (n > 1) nodes.get(id).name += ' (' + n + ' parts)'
console.error(found.length + ' meshes, ' + nodes.size + ' nodes')
console.log(JSON.stringify([...nodes.values()]))
