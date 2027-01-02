// node tools/make-simple.mjs [dist] [low|mid|high] : makes the simple street from the finished pieces in dist/ready.
import { build } from 'esbuild'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { simpleFile } from './simple-street/files.mjs'
import { chromium } from 'playwright'
import { preview } from 'vite'

const dist = process.argv[2] ?? 'dist', tier = process.argv[3] ?? 'low', only = process.env.NEAR?.split(',').map(Number), began = Date.now()
// Points of picture a metre, close by.
const fine = +(process.env.FINE ?? 24)
// How many pages bake side by side. Fewer need less memory.
const side = +(process.env.PAGES ?? 4)
// A page is closed after this many pieces, as that alone gives all its memory back.
const batch = +(process.env.BATCH ?? 100)
// What is done is saved here, so a bake that was stopped goes on from there. Work made by other code is not used again.
// KEEP=folder names another place, and KEEP= saves nothing.
const keep = process.env.KEEP ?? '.local/simple-kept'
if (keep) mkdirSync(keep, { recursive: true })
const keptAs = (...of) => keep + '/' + createHash('sha256').update(JSON.stringify(of)).digest('hex').slice(0, 24) + '.json'
async function onceOnly(name, make) {
  if (!keep) return make()
  if (existsSync(name)) return JSON.parse(readFileSync(name, 'utf8'))
  const value = await make()
  // Written beside it first, so a stop halfway leaves no broken file.
  writeFileSync(name + '.part', JSON.stringify(value))
  renameSync(name + '.part', name)
  return value
}
const said = what => console.log(((Date.now() - began) / 1000).toFixed(0) + ' s: ' + what)
const bundled = async name => (await build({
  entryPoints: ['tools/simple-street/' + name], bundle: true, write: false, format: 'iife',
  define: { 'import.meta.env.DEV': 'false', 'import.meta.env.PROD': 'true', 'import.meta.env.BASE_URL': '"/"',
    // A finished piece already names its pictures, so the build's own tables stay empty.
    __TEXTURE_TIERS__: '{}', __TEXTURE_PREVIEWS__: '{}', __SURFACE_HASHES__: '{}' } })).outputFiles[0].text
const listOf = name => JSON.parse(readFileSync(dist + '/ready/' + name + '.json', 'utf8'))
const world = listOf(tier === 'low' ? 'phone' : tier)
// Only the phone's list names the places to stand, and they are the same for all.
const { spots } = listOf('phone')
if (!spots.length) throw Error('The phone pack names no places to stand. Make it first with npm run ready -- --tier=low')
// NEAR=x,z,r takes only what is seen from within r metres of a place, for a trial.
const near = i => {
  const [x, z, r] = only, [px, py, pz] = spots.slice(i * 3, i * 3 + 3)
  return Math.hypot(px - x, pz - z) < r && py < 1.5
}
const wanted = ({ seen, box }) => {
  if (!seen.length) return Math.hypot(...[[0, only[0]], [2, only[1]]].map(([n, at]) => Math.max(box[n] - at, 0, at - box[n + 3]))) < only[2]
  for (let k = 0; k < seen.length; k += 2) for (let n = 0; n < seen[k + 1]; n++) if (near(seen[k] + n)) return true
}
const eyes = spots.filter((_, k) => !only || near(Math.floor(k / 3)))
const pieces = only ? world.pieces.filter(wanted) : world.pieces
const scripts = { 'bake.ts': await bundled('bake.ts'), 'seen.ts': await bundled('seen.ts'), 'join.ts': await bundled('join.ts') }
const server = await preview({ build: { outDir: dist }, preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
// Without these, headless Chrome draws on the processor, which is slow and holds up everything else.
const args = { darwin: ['--use-angle=metal'], win32: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] }[process.platform] ?? []
const path = process.env.CHROMIUM_PATH
const browser = await chromium.launch(path ? { executablePath: path, args } : { channel: 'chrome', args })
try {
  const address = 'http://127.0.0.1:' + server.httpServer.address().port
  const opened = async name => {
    const page = await browser.newPage()
    page.on('pageerror', error => said('error: ' + error.message))
    page.on('console', message => { if (/error|warning/.test(message.type())) said(message.text().slice(0, 300)) })
    await page.route('**/blank', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }))
    await page.goto(address + '/blank')
    await page.addScriptTag({ content: scripts[name] })
    return page
  }
  const made = new Map()
  async function eachPiece(files, work) {
    const waiting = [...files]
    await Promise.all(Array.from({ length: side }, async () => {
      while (waiting.length) {
        const page = await opened('bake.ts')
        for (const file of waiting.splice(0, batch)) await work(page, file)
        await page.close()
      }
    }))
  }
  const files = pieces.map(one => one.file), code = scripts['bake.ts']
  const { found, nears } = await onceOnly(keptAs('seen', code, scripts['seen.ts'], files, eyes), async () => {
    const look = await opened('seen.ts'), found = {}
    await eachPiece(files, async (page, file) => {
      const { points, owners, order, patches, before, clear, walls } =
        await onceOnly(keep && keptAs('shape', code, file), () => page.evaluate(file => shapePiece(file), file))
      const first = await look.evaluate(all => addShape(...all), [points, owners, order, patches])
      found[file] = { first, patches, before, clear, walls }
    })
    said(files.length + ' shapes')
    const nears = await look.evaluate(eyes => nearest(eyes), eyes)
    await look.close()
    return { found, nears }
  })
  const shapes = new Map(Object.entries(found))
  said(`looked round from ${eyes.length / 3} places: ${nears.filter(Boolean).length} of ${nears.length} patches are seen`)
  const nearOf = file => nears.slice(shapes.get(file).first, shapes.get(file).first + shapes.get(file).patches)
  // The pieces with lettering or stains that reach this one.
  const marks = new Map()
  for (const file of files) for (const cube of shapes.get(file).clear) marks.set(cube, [...marks.get(cube) ?? [], file])
  const beside = new Map(files.map(file =>
    [file, [...new Set(shapes.get(file).walls.flatMap(cube => marks.get(cube) ?? []))].filter(one => one !== file).sort()]))
  said([...beside.values()].reduce((sum, list) => sum + list.length, 0) + ' neighbours with lettering or stains')
  const nameOf = file => keep && keptAs('piece', code, file, fine, nearOf(file), beside.get(file))
  const done = files.filter(file => keep && existsSync(nameOf(file)))
  for (const file of done) made.set(file, JSON.parse(readFileSync(nameOf(file), 'utf8')))
  if (done.length) said(done.length + ' pieces were painted before')
  await eachPiece(files.filter(file => !made.has(file)), async (page, file) => {
    made.set(file, await onceOnly(nameOf(file), () => page.evaluate(all => bakePiece(...all), [file, fine, nearOf(file), beside.get(file)])))
    if (made.size % 300 === 0) said(made.size + ' pieces painted')
  })
  const all = pieces.map(one => made.get(one.file)), sum = of => all.reduce((n, one) => n + (of(one) ?? 0), 0)
  const whole = [...shapes.values()].reduce((n, one) => n + one.before, 0), left = sum(one => one.order?.length / 3 || 0)
  said(`${all.length} pieces, ${whole} triangles became ${left}, ` +
    (sum(one => one.wide * one.high) / 2 ** 20).toFixed(1) + ' million points of picture')
  if (process.env.WHY) for (const one of [...all].sort((a, b) => b.wide * b.high - a.wide * a.high).slice(0, 12))
    said([one.file, one.wide, one.high, one.patches].join(' '))
  const folder = dist + '/simple/' + tier
  mkdirSync(folder, { recursive: true })
  // What an earlier bake wrote. Each name carries a hash of its content, so the old ones would stay.
  for (const name of readdirSync(folder)) if (simpleFile.test('simple/' + tier + '/' + name)) unlinkSync(folder + '/' + name)
  const write = (name, type, data) => {
    const full = `${name}-${createHash('sha256').update(data).digest('hex').slice(0, 16)}.${type}`
    writeFileSync(folder + '/' + full, data)
    return full
  }
  const full = all.filter(one => one.wide), page = await opened('join.ts')
  const { places, wide: across, high } = await page.evaluate(sizes => window.rows(sizes), full.map(one => [one.wide, one.high]))
  await page.evaluate(high => startJoin(high), high)
  const points = [], spots = [], order = [], ranges = {}
  for (const [i, one] of full.entries()) {
    const [x, y] = places[i], start = points.length / 4
    const { wide, high: tall, colours, glow } = one
    await page.evaluate(([one, x, y]) => window.join(one, x, y), [{ wide, high: tall, colours, glow }, x, y])
    for (let k = 0; k < one.points.length; k += 3) points.push(one.points[k], one.points[k + 1], one.points[k + 2], 0)
    for (let k = 0; k < one.places.length; k += 2)
      spots.push(Math.round((x + one.places[k]) / across * 65535), Math.round((y + one.places[k + 1]) / high * 65535))
    ranges[one.file] = [order.length, one.order.length]
    for (const n of one.order) order.push(start + n)
  }
  const strips = await page.evaluate(() => joined()), names = {}
  const file = Buffer.concat([new Int16Array(points), new Uint16Array(spots), new Uint32Array(order)]
    .map(list => Buffer.from(list.buffer)))
  const street = write('street', 'bin', file)
  let load = file.length
  for (const kind of ['colours', 'glow']) names[kind] = strips[kind].map((text, i) => {
    const data = Buffer.from(text, 'base64')
    load += data.length
    return write(kind + '-' + i, 'webp', data)
  })
  writeFileSync(folder + '/street.json', JSON.stringify({ file: street, ...names, corners: points.length / 4, pieces: ranges }))
  said(`shapes ${(file.length / 2 ** 20).toFixed(1)} MB, pictures ${across} x ${high}, in all ${(load / 2 ** 20).toFixed(1)} MB to download`)
} finally {
  await browser.close()
  await server.close()
}
