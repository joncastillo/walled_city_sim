import * as T from 'three'
import { BundleGroup, WebGPURenderer } from 'three/webgpu'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { Chunk } from '../../../engine/chunk-stream'
import { openAt, walkingHeight } from '../../world/kowloon/navigation'
import { fitCanvas, walkWithKeys } from '../chunk-world/walk'
import { pictureCount, sharedPictures } from './shared-pictures'

// A trial: the alley from the exported chunks, drawn by WebGL or by WebGPU, to see what a change would gain.
// Open /apps-project/webgpu-alley/ on the dev server. Everything but the renderer is the same in both.
// ?engine=webgl draws with the renderer the game uses. ?bundle=off stops WebGPU from replaying recorded draw calls.
// ?bake=off leaves out the baked light.
// ?people=off leaves out the people. ?server=ADDRESS names the chunk server.
// Click to look around, walk with WASD, up the stairs too.
type Lamp = { at: number[], color: number[], strength: number, reach: number, fill: boolean }
type World = { chunks: Chunk[], lamps: Lamp[] }

const params = new URLSearchParams(location.search), server = params.get('server') ?? 'http://127.0.0.1:5393/'
const canvas = document.querySelector<HTMLCanvasElement>('#view')!, note = document.querySelector<HTMLElement>('#note')!
// Says on the page why it stopped, as a black picture tells nothing.
let stopped = false
function stop(reason: string) {
  if (!stopped) note.textContent = 'This page stopped: ' + reason + '\nReload to try again, or add ?engine=webgl to the address.'
  stopped = true
}
addEventListener('error', event => stop(event.message))
addEventListener('unhandledrejection', event => stop(String(event.reason?.message ?? event.reason)))
canvas.addEventListener('webglcontextlost', () => stop('the graphics card took its memory back'))

const wanted = params.get('engine') === 'webgl' ? 'webgl' : 'webgpu'
const gpu = wanted === 'webgpu' ? new WebGPURenderer({ canvas, antialias: true }) : undefined
const renderer = gpu ?? new T.WebGLRenderer({ canvas, antialias: true })
await gpu?.init()
if (gpu) gpu.onDeviceLost = info => stop('the graphics card let go of the page (' + info.message + ')')
// Without WebGPU in the browser, Three quietly draws with WebGL instead.
const engine = !gpu ? 'WebGL' : 'isWebGPUBackend' in gpu.backend ? 'WebGPU' : 'WebGL, as this browser has no WebGPU'
renderer.toneMapping = T.ACESFilmicToneMapping

const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, .05, 60), eyes = 1.4
scene.background = new T.Color('#05070b')
// The game paints bounced light on its walls, which the chunks leave out. An even light and stronger lamps stand in.
const lampGain = 5
scene.add(new T.HemisphereLight('#8fa0b8', '#4a3d30', 1.1))
const bundled = !!gpu && params.get('bundle') !== 'off'
const still: T.Object3D = bundled ? new BundleGroup() : new T.Group()
scene.add(still)

// The alley runs along z, from the arch at its south end past the barber, Uncle Keung and the noodle maker, with the
// first floors of the buildings on it. The paving lies just under nought, so it is in the layer below.
const inAlley = ([x, y, z]: number[]) => (x === -1 || x === 0) && y >= -1 && y <= 1 && z >= -3 && z <= 0
const world: World = await (await fetch(server + 'manifest.json')).json()
const chunks = world.chunks.filter(chunk => inAlley(chunk.id.split('_').map(Number)))
const lamps = world.lamps.filter(({ at: [x, y, z], fill, strength }) =>
  !fill && strength > 0 && Math.abs(x) < 7 && y < 4 && z > -20 && z < 7).slice(0, 12)
for (const lamp of lamps) {
  const light = new T.PointLight(new T.Color(...lamp.color), lamp.strength * lampGain, lamp.reach)
  light.position.fromArray(lamp.at)
  scene.add(light)
}

// Hands the baked light to the looks that have it. The chunks name it in their extras, as glTF has no word for it.
async function takeBakedLight({ scene, parser }: GLTF) {
  const looks = new Set<T.MeshStandardMaterial>()
  scene.traverse(part => { if (part instanceof T.Mesh && part.material.userData.light) looks.add(part.material) })
  for (const look of looks) {
    const { index, gain } = look.userData.light as { index: number, gain: number }
    const map = (await parser.getDependency('texture', index) as T.Texture).clone()
    map.channel = 1
    map.colorSpace = T.SRGBColorSpace
    look.lightMap = map
    look.lightMapIntensity = gain
  }
  bakedLooks += looks.size
}

// Keeps pictures sharp on floors and walls seen at a slant, as the game does. A chunk file has no word for it.
function sharpen(model: T.Object3D) {
  model.traverse(part => {
    if (!(part instanceof T.Mesh)) return
    for (const map of Object.values(part.material)) if (map instanceof T.Texture) map.anisotropy = 8
  })
}

let bakedLooks = 0
const loader = new GLTFLoader().register(sharedPictures), began = performance.now(), mixers: T.AnimationMixer[] = []
for (const [i, chunk] of chunks.entries()) {
  note.textContent = 'Loading piece ' + (i + 1) + ' of ' + chunks.length
  const made = await loader.loadAsync(server + chunk.file)
  if (params.get('bake') !== 'off') await takeBakedLight(made)
  sharpen(made.scene)
  still.add(made.scene)
}
const list = params.get('people') === 'off' ? undefined : await fetch(server + 'people/list.json').catch(() => undefined)
const names: string[] = list?.ok ? await list.json() : []
for (const [i, name] of names.entries()) {
  note.textContent = 'Loading person ' + (i + 1) + ' of ' + names.length
  const made = await loader.loadAsync(server + 'people/' + name)
  sharpen(made.scene)
  scene.add(made.scene)
  const mixer = new T.AnimationMixer(made.scene)
  for (const clip of made.animations) mixer.clipAction(clip).play()
  mixers.push(mixer)
}
const loadSeconds = (performance.now() - began) / 1000

camera.position.set(-.19, eyes, 4.15)
const walk = walkWithKeys(camera, canvas, { open: (x, z, y) => openAt(x, z, .21, y), height: walkingHeight }, eyes)
const size = () => fitCanvas(camera, canvas, (width, height) => renderer.setSize(width, height, false))
size()
note.textContent = 'Preparing shaders'
const compiling = performance.now()
await renderer.compileAsync(scene, camera)
renderer.render(scene, camera)
const shaderSeconds = (performance.now() - compiling) / 1000

type Tally = { gaps: number[], work: number[], from: number, seconds: number, done: (report: object) => void }
let tally: Tally | undefined, last = performance.now(), shown = 0
const sorted = (list: number[]) => [...list].sort((a, b) => a - b)
const at = (list: number[], share: number) => +sorted(list)[Math.min(list.length - 1, Math.floor(list.length * share))].toFixed(2)

function report({ gaps, work }: Tally) {
  const total = gaps.reduce((sum, gap) => sum + gap, 0)
  return { engine, bundled, bakedLooks, ...pictureCount(), people: names.length, size: [canvas.width, canvas.height],
    loadSeconds: +loadSeconds.toFixed(1), shaderSeconds: +shaderSeconds.toFixed(1),
    frames: gaps.length, perSecond: +(gaps.length * 1000 / total).toFixed(1), middle: at(gaps, .5), slowestHundredth: at(gaps, .99),
    slowest: at(gaps, 1), workMiddle: at(work, .5), workSlowestHundredth: at(work, .99) }
}

renderer.setAnimationLoop((now: number) => {
  const seconds = Math.min(.1, (now - last) / 1000), gap = now - last
  last = now
  if (tally) {
    // The same slow walk up the alley for both, looking a little to each side.
    const gone = (now - tally.from) / 1000
    camera.position.set(-.19, eyes, 4.15 - gone * 15 / tally.seconds)
    camera.rotation.set(0, Math.sin(gone * .5) * .5, 0)
  } else walk(seconds)
  for (const mixer of mixers) mixer.update(seconds)
  size()
  const start = performance.now()
  renderer.render(scene, camera)
  const work = performance.now() - start
  if (tally) {
    tally.gaps.push(gap)
    tally.work.push(work)
    if (now - tally.from > tally.seconds * 1000) {
      tally.done(report(tally))
      tally = undefined
    }
  }
  if (stopped || now - shown < 500) return
  shown = now
  const way = engine + (bundled ? ', recorded draw calls' : '')
  note.textContent = way + '\n' + Math.round(1000 / gap) + ' frames a second, ' + work.toFixed(1) + ' ms of processor work a frame'
})
// For tools: walks the alley for some seconds and tells how long the frames took, in milliseconds.
Object.assign(window, { view: camera, measureWalk: (seconds = 20) => new Promise(done => {
  tally = { gaps: [], work: [], from: performance.now(), seconds, done }
}) })
