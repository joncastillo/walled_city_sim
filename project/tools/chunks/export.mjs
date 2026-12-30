// Writes the world out as chunks for the Unreal and web clients, from the game that host.mjs keeps open.
// node tools/chunks/export.mjs [--out=DIR] [--host=9333] [--cell=8] [--start=arrival] [--radius=METRES]
// With --radius only what stands that near the start is written. See docs/unreal/chunks.md.
import { chromium } from 'playwright'
import { build } from 'esbuild'
import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { sceneManifest, withLighting } from './scene-manifest.mjs'

const options = Object.fromEntries(process.argv.slice(2).map(word => word.replace(/^--/, '').split('=')))
const { out = '.local/chunks/world', host = '9333', cell = '8', start = 'arrival', radius, 'lighting-from': lightingFrom } = options
if (lightingFrom && radius) throw Error('Lighting-only export needs the full scene view.')
const here = dirname(fileURLToPath(import.meta.url)), folder = resolve(out)

async function publish(path, contents) {
  const staging = path + '.' + randomUUID() + '.tmp'
  await mkdir(dirname(path), { recursive: true })
  try {
    await writeFile(staging, contents)
    await rename(staging, path)
  } finally {
    await rm(staging, { force: true })
  }
}

// The page sends each finished file here. Only plain names under the output folder are taken.
const plain = /^(chunks|pictures)\/[\w.-]+$/
const pictureBytes = new Map()
const inbox = createServer(async (request, answer) => {
  answer.setHeader('Access-Control-Allow-Origin', '*')
  const name = new URL(request.url, 'http://x').searchParams.get('name') ?? ''
  if (request.method !== 'POST' || !plain.test(name)) return answer.writeHead(400).end()
  const parts = []
  for await (const part of request) parts.push(part)
  try {
    const bytes = Buffer.concat(parts)
    await publish(join(folder, name), bytes)
    if (name.startsWith('pictures/')) pictureBytes.set(name, bytes.length)
    answer.writeHead(200).end()
  } catch (error) {
    console.error('Could not publish ' + name, error)
    answer.writeHead(500).end()
  }
})
await new Promise(done => inbox.listen(0, '127.0.0.1', done))
const saveTo = 'http://127.0.0.1:' + inbox.address().port + '/'

const entry = join(here, 'page-entry.ts')
const bundle = await build({ entryPoints: [entry], bundle: true, write: false, format: 'iife', globalName: '__chunks' })
let browser
try {
  browser = await chromium.connectOverCDP('http://127.0.0.1:' + host)
  const page = browser.contexts().flatMap(context => context.pages()).find(one => one.url().includes('studyCapture'))
  if (!page) throw Error('No game page found. Start host.mjs first and wait for "ready".')
  await page.evaluate(bundle.outputFiles[0].text + ';window.__chunks = __chunks')
  if (lightingFrom) {
    const base = JSON.parse(await readFile(resolve(lightingFrom), 'utf8'))
    const lighting = await page.evaluate(() => window.__chunks.lighting())
    const manifest = withLighting(base, lighting)
    await publish(join(folder, 'lighting-base.txt'), base.assetRevision + '\n')
    await publish(join(folder, 'manifest.json'), JSON.stringify(manifest))
    console.log('Wrote ' + manifest.lamps.length + ' lights for ' + manifest.chunks.length + ' existing chunks.')
  } else {
    const spot = await page.evaluate(async name => (await import('/world/kowloon/starts.ts')).starts[name], start)
    if (!spot) throw Error('No start called ' + start)
    const around = radius ? { x: spot.x, z: spot.z, radius: Number(radius) } : undefined
    const began = Date.now()
    const told = setInterval(async () => {
      const line = await page.evaluate(() => window.__chunkNotes?.at(-1)).catch(() => undefined)
      if (line) console.log(line)
    }, 5000)
    const world = await page.evaluate(request => window.__chunks.run(request), { cell: Number(cell), around, start, saveTo })
      .finally(() => clearInterval(told))
    const pictures = new Set(world.chunks.flatMap(chunk => [...chunk.pictures, ...chunk.lightmaps]))
    for (const name of pictures) if (!pictureBytes.has(name)) throw Error('Missing exported picture size for ' + name)
    await publish(join(folder, 'manifest.json'), JSON.stringify(sceneManifest({ ...world, pictureBytes: Object.fromEntries(pictureBytes) })))
    const megabytes = Math.round(world.chunks.reduce((sum, chunk) => sum + chunk.bytes, 0) / 2 ** 20)
    console.log(world.chunks.length + ' chunks, ' + megabytes + ' MB of shapes, ' + world.lamps.length + ' lamps, in ' +
      Math.round((Date.now() - began) / 1000) + ' s, written to ' + folder)
  }
} finally {
  await browser?.close()
  inbox.close()
}
