// Path traced light for one of the places in mei-building/areas.ts and kwong-ming/areas.ts: npm run bake:area -- clinic
// Run it again after anything in the place changes. It exports the place as the game builds it, bakes it in Blender
// on the graphics card and packs the maps beside areas.ts. Take the gpu claim first (docs-project/scene-workflow.md).
//   --size 4096      size of the bake; the shipped copies are 2048 and 1024
//   --samples 4096   most Cycles samples a texel
//   --export-only    stop after writing the place
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { step, watchPage } from './build-steps.mjs'

const args = process.argv.slice(2)
const option = (name, fallback) => args.includes(name) ? Number(args[args.indexOf(name) + 1]) : fallback
const size = option('--size', 4096), samples = option('--samples', 4096)
const area = args[0]
if (!area || area.startsWith('--')) throw Error('Name the place to bake, such as: npm run bake:area -- clinic')
// Where each place keeps its maps, beside the code that names it.
const rooms = 'world/kowloon/buildings/mei-building/area-light'
const folders = { clinic: rooms, home: rooms, salon: rooms, landing: rooms }
const out = folders[area] ?? 'world/kowloon/ground/kwong-ming/area-light', work = '.local/area-bake/' + area
mkdirSync(work, { recursive: true })
mkdirSync(out, { recursive: true })
// Keep every temporary file beside the work, away from a small system drive.
process.env.TEMP = process.env.TMP = process.env.TMPDIR = resolve(work)

function blender() {
  if (process.env.BLENDER_PATH) return process.env.BLENDER_PATH
  for (const root of [process.env.ProgramFiles + '/Blender Foundation', join(process.cwd().slice(0, 3), 'dev/tools')].filter(existsSync)) {
    const exe = readdirSync(root).filter(n => /^Blender [0-9]/.test(n)).sort().reverse().map(n => join(root, n, 'blender.exe')).find(existsSync)
    if (exe) return exe
  }
  return 'blender'
}

step(1, 4, 'Loading ' + area + ' in the game')
const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, logLevel: 'error' })
let browser, data, stopWatch
try {
  await server.listen()
  browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: 'chrome' })
  const page = await browser.newPage({ viewport: { width: 640, height: 480 } })
  stopWatch = watchPage(page)
  await page.addInitScript(name => window.__areaExport = name, area)
  await page.goto(server.resolvedUrls.local[0] + '?textures=high&start=' + (folders[area] ? 'acupuncture' : 'provisions'), { timeout: 240000, waitUntil: 'commit' })
  await page.waitForFunction(() => window.__areaData, null, { timeout: 1500000, polling: 500 })
  data = await page.evaluate(() => JSON.stringify(window.__areaData))
} finally { stopWatch?.(); await browser?.close(); await server.close() }
const room = resolve(work, 'room.json')
writeFileSync(room, data)
const { parts: meshes, lamps } = JSON.parse(data)
console.log(meshes.length, 'meshes,', meshes.filter(m => m.receives).length, 'receive light,', meshes.filter(m => m.shines).length, 'shine,', lamps.length, 'lamps')
if (!meshes.some(m => m.shines) && !lamps.length) throw Error('No lit lamp found in the place')
if (args.includes('--export-only')) process.exit(0)

step(2, 4, 'Baking the light in Blender')
const light = resolve(work, 'light.exr'), uv = resolve(work, 'uv.bin')
const start = Date.now()
execFileSync(blender(), ['-b', '--factory-startup', '--python-exit-code', '1', '-P', 'tools-project/lighting/area_bake.py',
  '--', room, light, uv, String(size), String(samples)], { windowsHide: true, stdio: 'inherit' })
step(3, 4, 'Packing the light maps')
execFileSync('python', ['tools-project/lighting/area_pack.py', light.replace(/exr$/, 'npy'), out, work, room, uv, area], { stdio: 'inherit' })
step(4, 4, 'Done')
console.log('Baked in', Math.round((Date.now() - start) / 1000), 's')
