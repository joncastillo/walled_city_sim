// Path traced light for the acupuncture clinic: npm run bake:clinic. Run it again after anything in the room changes.
// It exports the clinic as the game builds it, bakes it in Blender on the graphics card and packs the maps into
// world/kowloon/buildings/mei-building/clinic-light/. Take the gpu claim first (docs-project/scene-workflow.md).
//   --size 4096      size of the bake; the shipped copies are 2048 and 1024
//   --samples 4096   most Cycles samples a texel
//   --export-only    stop after writing the room
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'

const args = process.argv.slice(2)
const option = (name, fallback) => args.includes(name) ? Number(args[args.indexOf(name) + 1]) : fallback
const size = option('--size', 4096), samples = option('--samples', 4096)
const out = 'world/kowloon/buildings/mei-building/clinic-light', work = '.local/clinic-bake'
mkdirSync(work, { recursive: true })

function blender() {
  if (process.env.BLENDER_PATH) return process.env.BLENDER_PATH
  for (const root of [process.env.ProgramFiles + '/Blender Foundation', join(process.cwd().slice(0, 3), 'dev/tools')].filter(existsSync)) {
    const exe = readdirSync(root).filter(n => /^Blender [0-9]/.test(n)).sort().reverse().map(n => join(root, n, 'blender.exe')).find(existsSync)
    if (exe) return exe
  }
  return 'blender'
}

const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, logLevel: 'error' })
let browser, data
try {
  await server.listen()
  browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: 'chrome' })
  const page = await browser.newPage({ viewport: { width: 640, height: 480 } })
  await page.addInitScript(() => window.__clinicExport = true)
  await page.goto(server.resolvedUrls.local[0] + '?start=acupuncture', { timeout: 240000 })
  await page.waitForFunction(() => window.__clinicData, null, { timeout: 600000, polling: 500 })
  data = await page.evaluate(() => JSON.stringify(window.__clinicData))
} finally { await browser?.close(); await server.close() }
const room = resolve(work, 'room.json')
writeFileSync(room, data)
const meshes = JSON.parse(data)
console.log(meshes.length, 'meshes,', meshes.filter(m => m.receives).length, 'receive light,', meshes.filter(m => m.shines).length, 'shine')
if (!meshes.some(m => m.shines)) throw Error('No lit tube found in the clinic')
if (args.includes('--export-only')) process.exit(0)

const light = resolve(work, 'light.exr'), uv = resolve(work, 'uv.bin')
const start = Date.now()
execFileSync(blender(), ['-b', '--factory-startup', '--python-exit-code', '1', '-P', 'tools-project/blender/b1/clinic_bake.py',
  '--', room, light, uv, String(size), String(samples)], { windowsHide: true, stdio: 'inherit', env: { ...process.env, TEMP: resolve(work), TMP: resolve(work) } })
execFileSync('python', ['tools-project/blender/b1/clinic_pack.py', light.replace(/exr$/, 'npy'), out, work, room, uv], { stdio: 'inherit' })
console.log('Baked in', Math.round((Date.now() - start) / 1000), 's')
