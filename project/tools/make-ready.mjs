// node tools/make-ready.mjs [dist] [--tier=low|mid|high] [--from=URL] exports prebuilt pieces into dist/ready.
// CHROMIUM_PATH names the browser, as in the other checks. MAKE adds to the address: '&trim=off' keeps every triangle.
import { mkdirSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { createHash, randomUUID } from 'node:crypto'
import { promisify } from 'node:util'
import { gzip } from 'node:zlib'
import { chromium, devices } from 'playwright'
import { preview } from 'vite'
import { readyCache } from './ready-cache.mjs'
import { watchPage } from './build-steps.mjs'

const cache = process.env.READY_CACHE === 'off' ? null : readyCache('.local/ready-cache/gzip-v1')
const press = promisify(gzip)
const input = process.argv.slice(2)
const directories = input.filter(arg => !arg.startsWith('--'))
const tier = input.find(arg => arg.startsWith('--tier='))?.slice('--tier='.length) ?? 'low'
const from = input.find(arg => arg.startsWith('--from='))?.slice('--from='.length)
const options = input.filter(arg => arg.startsWith('--')).map(arg => arg.split('=')[0])
if (directories.length > 1 || new Set(options).size !== options.length ||
    input.some(arg => arg.startsWith('--') && !/^--(?:tier|from)=.+$/.test(arg)) || !['low', 'mid', 'high'].includes(tier)) {
  throw Error('Use npm run ready -- [dist] [--tier=low|mid|high] [--from=URL].')
}
const phoneExport = tier === 'low', manifest = phoneExport ? 'phone' : tier
const dist = directories[0] ?? 'dist', folder = dist + '/ready', began = Date.now()
const said = what => console.log(((Date.now() - began) / 1000).toFixed(0) + ' s: ' + what)
const server = from ? null : await preview({ build: { outDir: dist }, preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const url = new URL('/play', from ?? 'http://127.0.0.1:' + server.httpServer.address().port)
const args = (process.env.CHROME_ARGS || (process.platform === 'darwin' ? '--use-angle=metal' : '')).split(' ').filter(Boolean)
const path = process.env.CHROMIUM_PATH
const browser = await chromium.launch(path ? { executablePath: path, args } : { channel: 'chrome', args })
try {
  const { defaultBrowserType, ...phone } = devices['iPhone 14 Pro Max']
  const page = await browser.newPage(phoneExport ? phone : { viewport: { width: 1920, height: 1080 } }), errors = []
  page.on('console', message => { if (message.text().startsWith('making: ')) said(message.text().slice(8)) })
  page.on('pageerror', error => errors.push(error.message))
  const stopReports = watchPage(page)
  const query = phoneExport ? 'safe=1&make' : 'make&loading=full&trim=off&textures=' + tier
  url.search = query + (process.env.MAKE ?? '')
  await page.goto(url.href, { waitUntil: 'commit' })
  const failed = new Promise((_, stop) => page.on('console', message => {
    if (message.type() === 'error' && !message.text().startsWith('Failed to load')) stop(Error('The page stopped: ' + message.text()))
  }))
  try {
    await Promise.race([failed, page.waitForFunction(() => window.kowloonMake, null, { timeout: 600000, polling: 500 })])
  } finally { stopReports() }
  // The far road hangs up its pictures and models as they arrive.
  await page.waitForLoadState('networkidle')
  // Drawing would only slow the work.
  await page.evaluate(() => { window.requestAnimationFrame = () => 0 })
  said('the street stands')
  mkdirSync(folder, { recursive: true })
  const prefix = phoneExport ? '' : tier + '-'
  const pieceName = new RegExp('^' + prefix + '[a-f0-9]{16}' + (phoneExport ? '' : '(?:\\.png)?') + '$')
  const saved = new Set()
  let sent = 0, reused = 0, warned = false
  function store(name, packed) {
    publish(name.endsWith('.png') ? name : name + '.bin', packed)
    sent += packed.length
    saved.add(name)
    if (saved.size % 100 === 0) said(saved.size + ' chunk and texture files saved')
  }
  await page.exposeFunction('reuseReadyPiece', async (name, digest) => {
    if (!pieceName.test(name) || name !== prefix + digest.slice(0, 16)) throw Error('Invalid piece name')
    if (saved.has(name)) return true
    const bytes = await cache?.read(digest)
    if (!bytes) return false
    store(name, bytes)
    reused++
    return true
  })
  // Write each piece as it is made so the desktop export need only hold one chunk's bytes at a time.
  await page.exposeFunction('saveReadyPiece', async (name, text, digest) => {
    if (!pieceName.test(name)) throw Error('Invalid piece name: ' + name)
    if (saved.has(name)) return
    const image = name.endsWith('.png'), bytes = Buffer.from(text, 'base64')
    const packed = image ? bytes : await press(bytes)
    store(name, packed)
    if (cache && !image && digest) {
      if (name !== prefix + digest.slice(0, 16) || createHash('sha256').update(bytes).digest('hex') !== digest)
        throw Error('Mismatched piece digest')
      await cache.save(digest, packed).catch(error => {
        if (!warned) console.warn('Ready cache unavailable', error.message)
        warned = true
      })
    }
  })
  const { world, report } = await page.evaluate(async useCache => {
    const { world, report } = await window.kowloonMake(async (name, file, digest) => {
      if (useCache && digest && !name.endsWith('.png') && await window.reuseReadyPiece(name, digest)) return
      const text = await new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result.split(',')[1])
        reader.onerror = () => reject(reader.error)
        reader.readAsDataURL(file)
      })
      await window.saveReadyPiece(name, text, digest)
    })
    return { world, report }
  }, !!cache)
  said(reused + ' compressed pieces reused')
  if (world.tier !== tier) throw Error('Expected a ' + tier + ' export but the browser built ' + world.tier + '.')
  if (!saved.size) throw Error('The game did not write any pieces. Rebuild the source before exporting.')
  if (errors.length) throw Error('The page stopped: ' + errors[0])
  publish(manifest + '.json', JSON.stringify(world))
  const mb = world.pieces.reduce((sum, piece) => sum + piece.mb, 0), meshes = world.pieces.reduce((sum, piece) => sum + piece.meshes, 0)
  said(`${world.pieces.length} pieces, ${mb.toFixed(0)} MB, ` +
    `${(sent / 1e6).toFixed(0)} MB to download, ${meshes} meshes, in ${saved.size} files`)
  console.log(JSON.stringify(report, null, 1))
} finally {
  await browser.close()
  await server?.close()
}

// The previous manifest stays usable while its replacement is being written.
function publish(name, data) {
  const target = folder + '/' + name, temporary = target + '.' + randomUUID() + '.tmp'
  writeFileSync(temporary, data)
  try { renameSync(temporary, target) } catch (error) {
    unlinkSync(temporary)
    throw error
  }
}
