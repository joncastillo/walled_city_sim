// node tools-project/bake-surfaces.mjs [room folder] [blender path]
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { sharedAliases, sharedSource, sourcePath } from './shared-source.mjs'

const args = process.argv.slice(2)
const refresh = args.includes('--refresh')
const plan = args.includes('--plan')
const [room, binary] = args.filter(arg => !['--refresh', '--plan'].includes(arg))
const target = room?.replaceAll('\\', '/').replace(/^project\//, '')
if (refresh && (!target || !existsSync(join(target, 'bake-scene.ts')))) {
  throw Error('--refresh requires one room folder containing bake-scene.ts')
}
function findBlender() {
  if (binary || process.env.BLENDER_PATH) return binary || process.env.BLENDER_PATH
  const roots = process.platform === 'win32'
    ? [process.env.ProgramFiles+'/Blender Foundation',join(process.cwd().slice(0,3),'dev/tools')] : []
  for (const root of roots.filter(existsSync)) {
    const exe = readdirSync(root).filter(name => /^Blender [0-9]/.test(name)).sort().reverse()
      .map(name => join(root,name,'blender.exe')).find(existsSync)
    if (exe) return exe
  }
  return 'blender'
}
if (target === '--devices') {
  execFileSync(findBlender(), ['-b','--factory-startup','--python-exit-code','1','--python-expr',`
import bpy
print('Blender', bpy.app.version_string)
prefs = bpy.context.preferences.addons['cycles'].preferences
chosen = None
for kind in ('OPTIX', 'CUDA', 'HIP', 'METAL'):
    try:
        prefs.compute_device_type = kind
    except TypeError:
        continue
    prefs.get_devices()
    for device in prefs.devices:
        if device.type == kind:
            print(kind, device.name)
            chosen = chosen or kind
print('Bake backend', chosen or 'CPU')
`], {stdio:'inherit'})
  process.exit(0)
}
const rooms = target ? [target] : readdirSync('world', { recursive:true, encoding:'utf8' })
  .map(file => file.replaceAll('\\','/')).filter(file => file.endsWith('/bake-scene.ts'))
  .map(file => 'world/' + file.slice(0, -'/bake-scene.ts'.length))
const recipe = ['engine/lighting/surface_bake.py','tools/pack_surfaces.py']
const diskPath = path => /^(engine|apps|tools)\/|^package(?:-lock)?\.json$/.test(path) && !existsSync(path) ? '../' + path : path
const hash = data => createHash('sha256').update(data).digest('hex')
const fingerprint = (files, panels = true) => hash(JSON.stringify(files.map(path => {
  const bytes = readFileSync(diskPath(path))
  if (!path.endsWith('.py')) return [path, hash(bytes)]
  let code = bytes.toString().replaceAll('\r\n','\n')
  // Keep the source digest for scenes that do not use the optional lighting block.
  if (!panels && path === recipe[0]) code = code.replace(/# Optional rectangular emitters[^]*?\n\n(?=image = bpy)/, '')
  return [path, hash(code)]
})))
const read = path => existsSync(path) ? JSON.parse(readFileSync(path,'utf8')) : {}
const cache = '.local/lightmaps'
mkdirSync(cache, {recursive:true})

async function exportRoom(folder, page, deps) {
  const errors = []
  page.on('response', response => {
    const url = new URL(response.url())
    if (response.status() >= 400) errors.push(url.pathname)
    const path = sourcePath(url)
    if (url.searchParams.has('url') || /^(node_modules|@|\.local)|surface-light\.(json|webp)$/.test(path)) return
    if (path && existsSync(diskPath(path))) deps.add(path)
    else if (path && existsSync('public/'+path)) deps.add('public/'+path)
  })
  await page.goto(server.resolvedUrls.local[0] + 'package.json')
  await page.evaluate(() => {
    window.__TEXTURE_TIERS__ = {}
    let seed = 931
    Math.random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
    // Wall clocks show the real time. At a fixed time their hands do not make every bake look out of date.
    const noon = new Date(2026, 0, 1, 10, 10).getTime()
    Date.now = () => noon
  })
  const data = await page.evaluate(async folder => {
    const { bakeScene } = await import('/' + folder + '/bake-scene.ts')
    const { unwrapBoxes } = await import('/engine/lighting/surface-bake.ts')
    const { room, size, lamp, lampColor, sky, samples, areaLights } = await bakeScene()
    await (await import('/materials/scans.ts')).scansReady()
    await (await import('/materials/painted.ts')).loadPainted()
    // Dynamic objects must neither receive nor cast a permanent shadow.
    const moving = []
    room.traverse(o => { if (o.userData.excludeFromBake) moving.push(o) })
    moving.forEach(o => o.removeFromParent())
    room.updateMatrixWorld(true)
    const { meshes, key } = unwrapBoxes(room, size)
    const chosen = new Set(meshes), objects = []
    room.traverse(o => {
      if (!o.isMesh || o.material.transparent || o.material.alphaTest) return
      const m = o.material, geo = o.geometry.clone().applyMatrix4(o.matrixWorld)
      const color = m.color.clone()
      if (m.map?.image?.width) {
        const c = document.createElement('canvas').getContext('2d')
        c.drawImage(m.map.image, 0, 0, 1, 1)
        const [r, g, b] = c.getImageData(0, 0, 1, 1).data
        color.multiply(m.color.clone().setRGB(r / 255, g / 255, b / 255, 'srgb'))
      }
      objects.push({ vertices: Array.from(geo.attributes.position.array),
        indices: geo.index ? Array.from(geo.index.array) : null, color: color.toArray(),
        uv: chosen.has(o) ? Array.from(geo.attributes.uv1.array) : null,
        lamp: m.isMeshBasicMaterial ? lamp : 0, metal: m.shininess > 65 || m.metalness > .6 })
    })
    return JSON.stringify({ objects, size, sky, samples, lampColor, key, areaLights })
  }, folder)
  if (errors.length) throw Error('Missing scene inputs: ' + errors.join(', '))
  return JSON.parse(data)
}

function render(folder, data, source) {
  const temp = mkdtempSync(join(tmpdir(), 'surfaces-'))
  try {
    const input = join(temp, 'room.json'), output = join(temp, 'light.npy')
    writeFileSync(input, JSON.stringify(data))
    console.log('Baking', folder)
    execFileSync(findBlender(), ['-b','--factory-startup','--python-exit-code','1','-P',diskPath(recipe[0]),'--',input,output],
      {windowsHide:true, stdio:'inherit'})
    execFileSync('python', [diskPath(recipe[1]), output, temp, data.key], {stdio:'inherit'})
    if (existsSync(folder+'/filter_light.py')) {
      execFileSync('python', [folder+'/filter_light.py', temp], {stdio:'inherit'})
    }
    const image = readFileSync(join(temp,'surface-light.webp'))
    const info = {...read(join(temp,'surface-light.json')), source, image:hash(image)}
    writeFileSync(folder+'/surface-light.webp.tmp',image)
    writeFileSync(folder+'/surface-light.json.tmp',JSON.stringify(info)+'\n')
    for (const ext of ['webp','json']) {
      const path = folder+'/surface-light.'+ext
      renameSync(path+'.tmp',path)
    }
  } catch (error) {
    if (error.code === 'ENOENT') throw Error('Missing '+error.path+' for '+folder+'. Check PATH and BLENDER_PATH.')
    throw error
  } finally {
    rmSync(temp,{recursive:true,force:true})
  }
}

let server, browser
try {
  let pending = 0
  for (const [index, folder] of rooms.entries()) {
    console.log('[' + (index + 1) + '/' + rooms.length + ']', folder)
    const state = cache+'/'+hash(folder).slice(0,16)+'.json'
    const old = read(state)
    const outputs = ['surface-light.json','surface-light.webp'].map(name => folder+'/'+name)
    if (!plan && !refresh && old.files?.every(existsSync) && old.digest === fingerprint(old.files)) {
      console.log('Unchanged lightmap',folder)
      continue
    }
    if (!server) {
      // Export scene inputs even if a previous bake is absent or corrupt.
      server = await createServer({configFile:false,cacheDir:cache+'/vite', optimizeDeps:{noDiscovery:true,include:['three','three/addons/loaders/GLTFLoader.js']},
        resolve:{alias:sharedAliases}, plugins:[sharedSource(),{
          name:'omit-lightmap-outputs', enforce:'pre',
          resolveId(id) {
            if (/\/surface-light\.(json|webp\?url)$/.test(id)) return '\0bake-output'
          },
          load(id) { if (id === '\0bake-output') return 'export default null' },
        }],
        server:{host:'127.0.0.1',port:0,hmr:false,watch:null},logLevel:'error'})
      await server.listen()
      browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: 'chrome' })
    }
    const deps = new Set([...recipe,...outputs,'tools-project/bake-surfaces.mjs','tools-project/shared-source.mjs','package-lock.json',folder+'/bake-scene.ts'])
    if (existsSync(folder+'/filter_light.py')) deps.add(folder+'/filter_light.py')
    const page = await browser.newPage()
    const data = await exportRoom(folder,page,deps)
    await page.close()
    const receivers = data.objects.filter(o => o.uv)
    if (!receivers.length || receivers.some(o => o.uv.some(v => !Number.isFinite(v) || v < 0 || v > 1))) {
      throw Error('Missing or invalid lightmap UVs for ' + folder)
    }
    if (plan) console.log(receivers.length, 'receivers,', data.size, 'px,', data.samples ?? 2048, 'samples')
    const source = hash(fingerprint(recipe, !!data.areaLights)+JSON.stringify(data))
    const info = read(outputs[0])
    if (refresh || info.key !== data.key || info.size !== data.size || source !== info.source || !existsSync(outputs[1]) || info.image !== hash(readFileSync(outputs[1]))) {
      if (plan) {
        pending++
        console.log('Pending', folder)
        continue
      }
      render(folder,data,source)
    } else console.log('Reused lightmap',folder)
    if (plan) continue
    const files = [...deps].sort()
    writeFileSync(state,JSON.stringify({files,digest:fingerprint(files)}))
  }
  if (plan) console.log(rooms.length, 'targets,', pending, 'pending,', rooms.length - pending, 'reusable')
  else console.log('Checked', rooms.length, 'lightmaps')
} finally {
  await browser?.close()
  await server?.close()
}
