import '../materials/grain'
import { exposureGain, look } from '../engine/lighting/look'
import { prepareView, soonSeen, warmShaders } from '../../engine/phone-start'
import { arrivals } from '../../engine/arrivals'
import { hideCovered } from '../../engine/hide-covered'
import { batchVisibility, useOcclusion } from '../../engine/batch-visibility'
import { entities, forgetParts } from '../../engine/entities'
import { phoneScale } from '../../engine/phone-scale'
import { bareUpstairs, configureTextures, graphicsLost, making, startsLow, tier, textureTier, phoneDetail, phoneDetailCap, phoneScenery, lightGraphics, paintLimit, textureTiers } from '../../engine/quality'
import { drawDistance } from '../../engine/graphics-preferences'
import { distanceSetting } from './distance-setting'
import { dropSentBatches, releaseGeometry } from '../../engine/release-geometry'
import { sendToCard } from '../../engine/send-all'
import { picturesAhead } from '../../engine/send-pictures'
import { shareBuffers } from '../../engine/shared-buffers'
import { freeAtOnce } from '../../engine/free-memory'
import { limitShaders } from '../../engine/old-shaders'
import { shaderWait } from '../../engine/shader-wait'
import { shadersReady } from '../../engine/shaders-ready'
import { viewDrawnToScreen } from '../../engine/reflection-format'
import { streamedGlass } from '../engine/streamed-glass'
import { firstDraws } from '../../engine/first-draws'
import { restScene } from '../../engine/still-scene'
import { shareShapes } from '../../engine/shared-shapes'
import { drawByShader } from '../../engine/draw-order'
import { drawsSlices } from '../../engine/three-internals'
import { shareFinishes } from '../../engine/ready-made/same-finish'
import { fetchPicturesInView, pictureInfo, picturesArrived, picturesAround, picturesInView, requestNearbyDetail, withoutFetching } from '../../engine/view-pictures'
import { fitTextures, releaseBitmaps } from '../../engine/phone-textures'
import { freeSparePictures } from '../../engine/spare-pictures'
import { fitViewport } from '../../apps/viewport'
import * as T from 'three'
import { mobileLights } from '../../engine/mobile-lights'
import { crashLog } from '../../engine/crash-log'
import { recoverLateFrames } from '../../engine/frame-clock'
import { timings } from '../../engine/stream-timing'
import { streamPace } from '../../engine/stream-pace'
import { frameLimit, frameSetting } from '../../engine/frame-limit'
import { memorySetting } from '../../engine/device-room'
import { viewScale } from '../../engine/view-scale'
import { waitingGame } from './waiting'
import { showSteps, stepBegin, stepCount, stepDone, stepFiles, stepsDrawn } from '../../engine/loading-steps'
import { showOwnerDebug } from './debug-controls'
import { deviceFacts, frameDrawn, loadStep, playStep, sceneWeight, weighWith } from '../../engine/debug-trail'
import { mark, stats } from '../engine/perf'
import { loadMode } from '../../engine/load-mode'
import { deferPaintedMaps, placePaintedMaps, updatePaintedMaps, paintWhenIdle, paintedMapsInfo } from '../../engine/lazy-maps'

const canvas = document.querySelector('canvas')!
const params = new URLSearchParams(location.search)
const wantsGpu = params.get('engine') === 'webgpu'
const comparison = params.has('render-compare')
const matchedDraw = params.get('render-compare') === 'direct'
let native: Awaited<ReturnType<typeof import('./native-renderer').nativeRenderer>> | undefined
// Recovery uses a single sample per pixel to leave more graphics memory for the street.
const fallback = new URLSearchParams(location.search).get('safe') === '1'
const recovering = new URLSearchParams(location.search).has('graphics-retry')
const antialias = !recovering && !startsLow()
const renderer = new T.WebGLRenderer({ canvas: wantsGpu ? document.createElement('canvas') : canvas, antialias })
// Reading back each shader's log stalls the first frame, so only development checks it.
// ?stats skips it as well, so measured loads match the live site.
renderer.debug.checkShaderErrors = import.meta.env.DEV && !new URLSearchParams(location.search).has('stats')
const ready = configureTextures(renderer.getContext() as WebGL2RenderingContext, event => {
  // Only the visible renderer can interrupt the visit. WebGPU also uses a
  // secondary WebGL context for asset preparation.
  if (wantsGpu) return deviceFacts({ auxiliaryContextLost: true })
  renderer.setAnimationLoop(null)
  lostGraphics((event as WebGLContextEvent).statusMessage || '')
})
const safe = lightGraphics
// Before anything is sent to the card. ?buffers=own gives each list of numbers its own buffer again, to compare.
// ?free=later leaves finished lists to the browser, to compare.
// ?shaders=keep never gives one back, to compare.
if (safe && !wantsGpu && new URLSearchParams(location.search).get('shaders') !== 'keep') limitShaders(renderer, 300)
freeAtOnce(safe && new URLSearchParams(location.search).get('free') !== 'later')
if (safe && !wantsGpu && new URLSearchParams(location.search).get('buffers') !== 'own') shareBuffers(renderer.getContext() as WebGL2RenderingContext)
const mobile = matchMedia('(pointer:coarse)').matches || tier === 'low' || phoneScenery !== 'low'
// On a computer all shaders read the point lamps from one shared buffer (tools/three-patch.ts). ?lamps=each is the old way.
Object.assign(globalThis, { __lampBuffer: tier !== 'low' && !mobile && new URLSearchParams(location.search).get('lamps') !== 'each' })
const scene = new T.Scene()
// Never advance to uploads or a first frame after losing the active renderer.
// A new visit builds a new scene. The interrupted one keeps its recovery UI.
let interrupted: Error | undefined
function requireGraphics() {
  if (interrupted) throw interrupted
}
function lostGraphics(reason: string) {
  if (interrupted) return
  const message = wantsGpu ? 'WebGPU device lost.' : 'WebGL context lost.'
  interrupted = new Error(message)
  const startup = document.querySelector<HTMLElement>('#startup')!
  const stage = startup.hidden ? 'walking' : startup.querySelector('span')?.textContent?.slice(0, 160)
  const detail = reason.trim().slice(0, 200)
  const info = native?.gpu.info ?? renderer.info
  deviceFacts({ graphicsLoss: { message, reason: detail, stage, textures: info.memory.textures,
    geometries: info.memory.geometries, programs: wantsGpu ? undefined : renderer.info.programs?.length } })
  graphicsLost(message)
  startup.dataset.rendererError = detail || message
  void showOwnerDebug(startup, 'failure')
  loadStep('the graphics were lost')
}

// Notes for the "Send debug info" button: what this device is, and how much the scene holds at each step of loading.
function describeForDebug() {
  const gl = renderer.getContext(), names = gl.getExtension('WEBGL_debug_renderer_info')
  deviceFacts({ requestedRenderer: wantsGpu ? 'WebGPU' : 'WebGL', renderer: wantsGpu ? 'initializing' : 'WebGL',
    requestedTextures: params.get('textures') || 'auto', graphics: tier, textureTier, lighterGraphics: safe, card: gl.getParameter(names ? names.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
    largestPicture: renderer.capabilities.maxTextureSize, build: import.meta.url.split('/').pop() })
  weighWith(building => sceneWeight(scene, ...(building ? [building] : [])))
}
describeForDebug()
// Retry only the file that failed. Keep the rest of the scene cached.
const retry = new URLSearchParams(location.search).get('asset-retry')
if (retry) T.DefaultLoadingManager.setURLModifier(file => {
  const url = new URL(file, location.href)
  if (url.origin !== location.origin || !url.pathname.endsWith('/' + retry.split(':')[0])) return file
  url.searchParams.set('retry', retry)
  return url.href
})
// Inspect the current world on demand, including actors added after startup.
const sceneEntities = (kind?: Parameters<typeof entities>[1]) => entities(scene, kind)
Object.assign(window, { sceneEntities })
// Lets the hierarchy harvest note which module adds each object.
if (import.meta.env.DEV) (window as any).__watch?.(T.Object3D.prototype)
const camera = new T.PerspectiveCamera(68, 1, 0.035, 70)
distanceSetting('draw-distance', 'distance', value => {
  camera.far = drawDistance(value)
  camera.updateProjectionMatrix()
})
document.querySelector<HTMLButtonElement>('#reset-distances')!.onclick = () => {
  for (const field of document.querySelectorAll<HTMLSelectElement>('#draw-distance, #box-distance, #detail-radius')) {
    field.value = 'auto'
    field.dispatchEvent(new Event('change'))
  }
}
// Bound the total pixel count on large displays and after rotation.
const phone = tier === 'low' && (safe || matchMedia('(pointer: coarse)').matches)
const ratio = phone || tier === 'mid' ? Math.min(devicePixelRatio, 1.25) : tier === 'low' ? .75 : undefined
const resolution = document.querySelector<HTMLSelectElement>('#resolution')!
const adjustable = phone && !params.has('studyCapture') && !params.has('sweep')
let adaptive = phone && !params.has('studyCapture') ? phoneScale(fallback) : null
// A recovery must always start at the smaller size, even after a sharp session.
if (adjustable && !fallback) {
  let choice = params.get('resolution')
  if (!choice) {
    try { choice = localStorage.getItem('resolution') } catch { /* Optional. */ }
  }
  // The sharper view unless the player chose the other one.
  if (choice !== 'auto') {
    resolution.value = 'sharp'
    adaptive = phoneScale(false, true)
  }
}
const setRatio = fitViewport({
  domElement: canvas,
  setDrawingBufferSize: (width, height, pixelRatio) =>
    (native?.gpu ?? renderer).setDrawingBufferSize(width, height, pixelRatio),
}, camera, mobile, undefined,
  adaptive ? Math.min(devicePixelRatio, adaptive.ratio) : ratio, adaptive?.maxPixels ?? (phone ? 560000 : params.has('preview') ? undefined : 2560000))
if (adjustable) {
  resolution.hidden = false
  resolution.onchange = () => {
    adaptive = phoneScale(fallback, resolution.value === 'sharp')
    setRatio(Math.min(devicePixelRatio, adaptive.ratio), adaptive.maxPixels)
    const url = new URL(location.href)
    url.searchParams.set('resolution', resolution.value)
    history.replaceState(history.state, '', url)
    try { localStorage.setItem('resolution', resolution.value) } catch { /* Optional. */ }
  }
}
// A computer lowers its resolution by itself while its graphics chip cannot keep up (engine/view-scale.ts).
// "Full resolution" in the menu turns that off. Captures and previews always get the full picture.
const scalable = !phone && !params.has('studyCapture') && !params.has('sweep') && !params.has('preview')
const fullRatio = ratio ?? Math.min(devicePixelRatio, mobile ? 1 : 1.75), fullPixels = 2560000
let viewScaling = scalable && !comparison ? viewScale() : null
if (scalable) {
  let choice = params.get('resolution')
  if (!choice) {
    try { choice = localStorage.getItem('resolution') } catch { /* Optional. */ }
  }
  resolution.options[1].textContent = 'Full resolution'
  if (choice === 'sharp') {
    resolution.value = 'sharp'
    viewScaling = null
  }
  resolution.hidden = false
  resolution.onchange = () => {
    viewScaling = resolution.value === 'sharp' ? null : viewScale()
    setRatio(fullRatio, fullPixels)
    try { localStorage.setItem('resolution', resolution.value) } catch { /* Optional. */ }
  }
}
// On a screen faster than 60 a second, frames are limited to about 60. The menu can change that (engine/frame-limit.ts).
const pace = frameLimit()
frameSetting(document.querySelector<HTMLSelectElement>('#frames')!, pace)
if (safe) memorySetting(document.querySelector<HTMLSelectElement>('#memory-use')!)
// How long the page's script worked on the last frame. Tells the automatic resolution whether pixels are the limit.
let scriptMs = 0

function setupControlsPanel() {
  const toggle=document.querySelector<HTMLButtonElement>('#controls-toggle')!
  toggle.onclick=()=>toggle.setAttribute('aria-expanded',String(toggle.getAttribute('aria-expanded')!=='true'))
}
setupControlsPanel()

// Where the player is and what the frame costs, for the notes of the "Send debug info" button.
function playState() {
  const { render, memory, programs } = renderer.info, at = camera.position
  return 'at ' + at.x.toFixed(1) + ', ' + at.y.toFixed(1) + ', ' + at.z.toFixed(1) + ' with ' + render.calls + ' draws and ' + render.triangles +
    ' triangles. On the card: ' + memory.geometries + ' meshes, ' + memory.textures + ' pictures, ' + (programs?.length ?? 0) + ' shaders. Resolution ' +
    (viewScaling ? Math.round(viewScaling.share * 100) + '% of full' + (viewScaling.held ? ' (' + viewScaling.held + ')' : '') : adaptive ? 'ratio ' + adaptive.ratio : 'full') +
    ', frame limit ' + pace.choice + ', script ' + Math.round(scriptMs) + ' ms a frame'
}

export async function start() {
  const bar = document.querySelector<HTMLProgressElement>('#startup progress')!
  const label = document.querySelector<HTMLElement>('#startup span')!
  function progress(value: number, message: string, sized = true) {
    requireGraphics()
    // A stage that only counts up, such as the shaders, is noted once.
    if (value !== bar.value) loadStep(message, sized)
    bar.value = value
    label.textContent = safe ? 'Lighter graphics - ' + message : message
    if (mobile) {
      try { sessionStorage.setItem('startup-stage', message) } catch { /* Storage may be blocked. */ }
    }
  }
  progress(5, 'Loading street assets...')
  mark('code')
  const query = new URLSearchParams(location.search)
  const mode = query.get('preview')
  const desktopReady = tier !== 'low' && (!mobile || phoneScenery !== 'low') && query.get('ready') === 'on'
  if (wantsGpu) {
    // The street made ahead (textures=low), or all of it at High on a desktop.
    if (mode || query.has('studyCapture') || !safe && !desktopReady && (tier !== 'high' || mobile || loadMode !== 'full')) {
      ready()
      throw Error('WebGPU uses Low, prebuilt Mid or High on a desktop, or High with full loading.')
    }
    try {
      native = await (await import('./native-renderer')).nativeRenderer(canvas, antialias, lostGraphics)
      deviceFacts({ renderer: 'WebGPU' })
      native.gpu.setDrawingBufferSize(canvas.clientWidth, canvas.clientHeight, fullRatio)
      native.gpu.shadowMap.enabled = true
    } catch (error) {
      ready()
      throw error
    }
  }
  requireGraphics()
  const activeRenderer = native?.gpu ?? renderer
  if (native) scene.userData.nativeWebGPU = true
  if (query.has('stats')) Object.assign(window, {
    kowloonView: { renderer: activeRenderer, scene, camera },
    kowloonBackend: native ? 'WebGPU' : 'WebGL', kowloonUntranslated: native?.untranslated,
  })
  // Room finishes painted in code start small and are finished near the player. Captures get them in full.
  // A desktop at High with full loading finishes them all on the loading screen, so no frame of play pays for one.
  // ?paint=later is the old way.
  const paintFirst = tier === 'high' && !mobile && loadMode === 'full' && query.get('paint') !== 'later'
  if (!mode && !query.has('studyCapture') && !paintFirst && !making) deferPaintedMaps(tier === 'high' ? Infinity : fallback ? 256 : phone ? 512 : 1024)
  // ?parts keeps the records for a script that studies the scene of a phone.
  if (safe && !mode && !query.has('studyCapture') && !query.has('parts')) forgetParts()
  // Surface pictures are downloaded as the player gets to see them. ?pictures=first fetches all of them on the
  // loading screen, to compare. On a phone those near the player get sharper ones; ?sharp=off leaves them.
  if (!mode && !query.has('studyCapture') && query.get('pictures') !== 'first')
    fetchPicturesInView(tier === 'high' ? Infinity : tier === 'mid' ? 1024 : 512, safe && query.get('sharp') !== 'off')
  // The block gets corner shading, filmic exposure and sun shadows on High. ?light=flat shows it without them.
  const blockLit = mode === 'block' && tier === 'high' && query.get('light') !== 'flat'
  const cinematic = (!mode || blockLit) && tier === 'high' && !mobile && renderer.extensions.has('EXT_color_buffer_float')
  const played = !mode && !query.has('studyCapture'), cardNow = played && query.get('card') !== 'later'
  const sendFirst = !native && !matchedDraw && cinematic && cardNow && loadMode === 'full', tryShaders = !cinematic && tier === 'mid' && !safe && !mobile && cardNow
  // The loading screen lists only the steps that this device goes through.
  if (played) showSteps(document.querySelector<HTMLElement>('#startup')!, [
    { id: 'parts', name: 'Rooms and furniture' },
    { id: 'goods', name: 'Shops and goods' },
    { id: 'people', name: 'People' },
    ...(bareUpstairs ? [] : [{ id: 'walls', name: 'Painting walls' }]),
    { id: 'street', name: 'Building the street' },
    ...(native || (!safe && !mobile) ? [{ id: 'shaders', name: 'Building shaders' }] : []),
    ...(safe || sendFirst || tryShaders ? [{ id: 'card', name: 'Warming up the graphics' }] : []),
    ...(picturesInView() ? [{ id: 'pictures', name: 'Pictures in view' }] : []),
  ])
  const pauseGame = played ? waitingGame(document.querySelector<HTMLElement>('#startup')!) : undefined
  const pauseMobile = mobile ? pauseGame : undefined
  // The street's own code asks for its first files as it loads, so count from here.
  if (played) stepFiles(T.DefaultLoadingManager, 'parts', textureTiers())
  renderer.shadowMap.enabled = cinematic
  renderer.shadowMap.type = T.PCFShadowMap
  viewDrawnToScreen(!cinematic && !native && !matchedDraw)
  // The lens brightens the night on High (engine/lens.ts). A phone has no lens, and its screen is small, so there the
  // renderer lifts the dark parts. This curve lifts the dark most and lamps hardly.
  if (safe && query.get('bright') !== 'off') {
    renderer.toneMapping = T.ReinhardToneMapping
    renderer.toneMappingExposure = Number(query.get('bright')) || 3.2 * exposureGain
    // Few lamps reach indoors there, so what they miss would be black.
    scene.add(new T.AmbientLight('#b9b2a4', Number(query.get('fill') ?? .18)))
  } else if (played && !safe && !native && !cinematic && !matchedDraw) {
    // The direct WebGL path has no lens to apply the camera gain.
    renderer.toneMapping = T.LinearToneMapping
    renderer.toneMappingExposure = exposureGain
  }
  const direct = matchedDraw ? (await import('./native-renderer')).directDraw(activeRenderer, camera) : null
  const makeLens = native && !matchedDraw ? await import('../../engine/webgpu-lens') : undefined
  // The street made ahead has no lens on WebGL either, and gets the same curve here.
  if (native && safe) Object.assign(native.gpu, { toneMapping: renderer.toneMapping, toneMappingExposure: renderer.toneMappingExposure })
  const gpuLens = native && (safe ? makeLens?.webgpuPlain(native.gpu, camera) : makeLens?.webgpuLens(native.gpu, camera))
  const { draw: webglDraw, warm, target } = cinematic && !direct && !native
    ? (await import('../../engine/lens')).lens(renderer, camera)
    : { draw: direct ?? ((world: T.Scene) => renderer.render(world, camera)),
        warm: (world: T.Scene, told?: (ready: number, of: number, what: string) => void, wanted?: (object: T.Object3D) => boolean) =>
          shadersReady(renderer, world, camera, null, told, wanted, pauseMobile), target: null }
  const renderScene = gpuLens?.draw ?? webglDraw
  // The lens and the comparison renderer already read scene.userData.exposure.
  // Direct WebGL and the phone curve need the same outdoor change on the renderer.
  const useRendererExposure = played && !matchedDraw && (safe ? !query.has('bright') : !native && !cinematic)
  const baseGain = activeRenderer.toneMappingExposure
  const draw = useRendererExposure ? (world: T.Scene) => {
    activeRenderer.toneMappingExposure = baseGain * (world.userData.outdoorExposure ?? 1)
    renderScene(world)
  } : renderScene
  // A computer on High or Mid skips what walls hide. ?occlusion=off draws everything in view, to compare.
  // So does a phone on lighter graphics: looking up the lane from the barber's, everything in that direction was
  // 7,182 meshes and 775 MB on the card, and an iPhone closed the page (docs/architecture.md).
  // ?occlusion=on tries it on Low elsewhere, where it is not yet proven.
  const hide = query.get('occlusion')
  // ?late=on does not wait for the answers. It doubled the speed on a Mac, but an iPhone 14 Pro Max was no quicker.
  const late = query.get('late') === 'on'
  if (!native && !matchedDraw && (hide === 'on' ||
      ((cinematic || safe || (tier === 'mid' && !mobile && !recovering)) && !mode && hide !== 'off'))) {
    useOcclusion((await import('../../engine/occlusion-cull')).enableOcclusion(renderer, late))
  }
  let nextDraw: (() => void) | undefined
  const tick =
    mode === 'office' ? (await import('../world/kowloon/studies/offices/preview')).preview(scene, camera, canvas)
    : mode === 'rubber' ? (await import('../world/kowloon/lung-chun-back/rubber/preview')).preview(scene, camera, canvas)
    : mode === 'plastic-chair' ? (await import('../components/household/plastic-chair/preview')).preview(scene,camera)
    : mode === 'water-can' ? await (await import('../components/household/water-can/preview')).preview(scene,camera)
    : mode === 'broom' ? (await import('../components/household/broom/preview')).preview(scene,camera)
    : mode === 'fan' ? (await import('../components/household/wall-fan/preview')).preview(scene, camera)
    : mode === 'notice' ? (await import('../components/signs/notice/preview')).preview(scene, camera)
    : mode === 'saloon' ? (await import('../components/vehicles/saloon/preview')).preview(scene, camera)
    : mode === 'taxi' ? await (await import('../components/vehicles/taxi/preview')).preview(scene, camera)
    : mode === 'staff' ? await (await import('../components/characters/worker/preview')).preview(scene,camera,canvas)
    : mode === 'mei'
      ? await (await import('../components/characters/mei/preview')).preview(scene, camera, canvas)
        : mode === 'sign'
          ? (await import('../components/signs/enamel/preview')).preview(scene, camera)
          : mode === 'fable' ? await (await import('../world/kowloon/ground/tung-tau-tsuen/fable-zone/preview')).preview(scene, camera)
          : mode === 'block' ? await (await import('../world/kowloon/north-block/preview')).preview(scene, camera, canvas)
    : mode === 'street' ? (await import('../world/kowloon/ground/kwong-ming/rebuild/walk')).rebuilt(scene, camera, canvas)
    : mode === 'plan' ? (await import('../world/kowloon/ground/kwong-ming/graybox/preview')).preview(scene, camera, canvas)
    : mode === 'pipe'
            ? (await import('../components/plumbing/pipe/preview')).preview(scene, camera, canvas)
            : await (await import('./explore')).explore(scene, camera, canvas, mobile, progress, capture => { nextDraw = capture })
  const laterAreas = scene.getObjectByName('later-areas')
  const glass = scene.userData.readyMade && laterAreas && tier === 'high' && !mobile
    ? streamedGlass(scene, laterAreas) : undefined
  native?.prepareReflections(scene, camera)
  if (making && tier !== 'low') {
    if (tier === 'mid') fitTextures(scene, 1024, false, paintLimit)
    ready()
    return
  }
  // The plain boxes stay until what replaces them can be drawn.
  if (native) scene.userData.waits = native.arrivals.waits
  progress(80, 'Preparing street graphics...')
  stepDone('street')
  await new Promise(resolve => setTimeout(resolve, 16))
  mark('scene')
  const fixtureShadows = !mode && tier === 'high' && !mobile && query.get('fixtureShadows') !== 'off'
    ? native?.fixtureShadow : undefined
  const relight = mobile || !mode || mode === 'block'
    ? mobileLights(scene, safe ? 3 : tier === 'low' ? 5 : mobile ? 9 : 16, fixtureShadows, look.fixturePower) : null
  const cleanTextures = tier === 'low' && !native ? releaseBitmaps(scene, renderer) : null
  // The far stretch of road builds itself during play, an object at a time.
  const farRoad = mode ? undefined : scene.getObjectByName('fable-zone')
  const arrive = !native && farRoad ? arrivals(renderer, scene, camera, farRoad, target, sendFirst) : undefined
  const arriveAreas = !native && laterAreas ? arrivals(renderer, scene, camera, laterAreas, target, sendFirst) : undefined
  const pictures = picturesInView() ? picturesAround(scene, camera) : null
  if (pictures && phoneDetailCap !== 'low' && query.get('sharp') !== 'off') {
    const nearby = document.querySelector<HTMLSelectElement>('#nearby-textures')!
    const status = document.querySelector<HTMLOutputElement>('#nearby-texture-status')!
    nearby.hidden = false
    nearby.options[2].disabled = phoneDetailCap !== 'high'
    nearby.onchange = () => {
      const high = nearby.value === 'high'
      nearby.selectedIndex = 0
      if (!requestNearbyDetail(camera, high, count => {
        status.value = count ? `Sharpened ${count} nearby textures.` : 'No additional textures loaded for this view.'
      })) return
      status.hidden = false
      status.value = high ? 'Requesting Ultra textures for this view...' : 'Requesting Mid textures for this view...'
    }
  }
  // ?ahead=off sends a picture only when it first comes into view, to compare.
  // A weaker computer gets what is closest, and less of it a frame.
  const near = tier === 'high' ? undefined : { range: 14, pixelsAFrame: 3e5 }
  const ahead = !native && !matchedDraw && !safe && !mode && cardNow && loadMode === 'full' && query.get('ahead') !== 'off' ? picturesAhead(renderer, scene, camera, near) : null
  let untried: ReturnType<typeof firstDraws> | null = null
  // Shaders are tried out in the picture that the scene is drawn into, as each is built for that one.
  const tryOut = (work: () => void) => withoutFetching(() => {
    renderer.setRenderTarget(target)
    try { work() } finally { renderer.setRenderTarget(null) }
  })
  const loadingPace = desktopReady && scene.userData.readyMade && query.get('streamPace') !== 'off' ? streamPace() : null
  let previous = 0, measure: ReturnType<typeof stats> = null
  function frame(ms: number) {
    const at = timings ? performance.now() : 0, gap = previous && !document.hidden ? ms - previous : 0
    if (adaptive && previous && adaptive.sample(document.hidden ? 0 : ms - previous, !!scene.userData.waitingMeshes))
      setRatio(Math.min(devicePixelRatio, adaptive.ratio), adaptive.maxPixels)
    scene.userData.sharpView = !!adaptive && adaptive.ratio >= 2
    if (viewScaling && previous && viewScaling.sample(document.hidden ? 0 : ms - previous, scriptMs, pace.frameMs))
      setRatio(fullRatio * viewScaling.share, fullPixels * viewScaling.share ** 2)
    if (loadingPace) {
      loadingPace.sample(document.hidden || !previous ? 0 : ms - previous, scriptMs, pace.streamFrameMs)
      scene.userData.arrivalRest = loadingPace.restMs
      scene.userData.streamRecovery = loadingPace.recovering
    }
    measure?.begin()
    tick(ms / 1000, Math.min(0.05, (ms - previous) / 1000))
    if (loadingPace && native) native.arrivals.budget(loadingPace.shaderMs, camera, ms)
    previous = ms
    // Capture scripts may hold the camera for a study view. Dev server only.
    if (import.meta.env.DEV) (window as any).__shot?.(camera, scene)
    glass?.(camera)
    relight?.(camera)
    stream()
    pictures?.(ms)
    arrive?.()
    arriveAreas?.()
    untried?.whenStill(ms, tryOut)
    ahead?.frame(ms)
    const drawing = timings ? performance.now() : 0
    draw(scene)
    const capture = nextDraw
    nextDraw = undefined
    capture?.()
    const drawn = timings ? performance.now() : 0
    streaming?.drawn()
    cleanTextures?.(ms)
    measure?.end()
    timings?.frame({ at, gap, update: drawing - at, draw: drawn - drawing, total: performance.now() - at,
      rest: loadingPace?.restMs, shader: loadingPace?.shaderMs, structure: native?.arrivals.structureMs })
  }
  // Compile all shaders side by side. Drawing first would compile them one at a time.
  tick(0, 0)
  glass?.(camera)
  relight?.(camera)
  placePaintedMaps(scene)
  // The offline recorder advances one pose at a time. It does not need to draw the city.
  if (import.meta.env.DEV && query.has('castCapture')) {
    Object.assign(window, { __stepCast: tick })
    ready()
    return
  }
  // A phone rests between these, so that the page gives back what each one leaves behind.
  const prepare = async (percent: number, what: string) => {
    if (!safe || mode) return
    progress(percent, what)
    await new Promise(resolve => setTimeout(resolve, 60))
  }
  await prepare(82, 'Making pictures smaller for this phone...')
  if (tier !== 'high') fitTextures(scene, tier === 'low' ? 512 : 1024, safe && !phoneDetail(), paintLimit)
  mark('resize')
  // A phone takes meshes off the graphics card again as the player turns away, so the page keeps its copy.
  const meshLimit = safe && !native && !mode && !query.has('studyCapture') ? Number(query.get('meshLimit') ?? (fallback ? 1800 : 2600)) : 0
  await prepare(84, 'Packing shapes...')
  if (tier !== 'high') releaseGeometry(scene, safe, meshLimit > 0)
  // The far road is built now and not during play: before the shaders are handed over, as its painting reads pixels back
  // from the card and each reading would wait behind every shader, and before the scene is looked over for what walls
  // hide, or nothing on it would ever be hidden.
  if (!safe && !mobile && loadMode === 'full') {
    const builtFrom = performance.now(), buildNext = farRoad?.userData.buildNext
    if (buildNext && native) {
      progress(85, 'Finishing distant streets...', false)
      await stepsDrawn()
    }
    let sections = 0
    while (buildNext?.()) {
      if (native) {
        requireGraphics()
        sections++
        stepCount('street', 0, 0, 'finishing distant streets, section ' + sections)
      }
      await new Promise(resolve => setTimeout(resolve))
    }
    // Its lamp joins the fixed number of lamps first, or every shader would be built again for one more.
    relight?.(camera)
    if (query.has('stats')) Object.assign(window, { kowloonFarRoadMs: Math.round(performance.now() - builtFrom) })
  }
  // Still things that look alike then go to the card together, on every device that builds the city itself. A phone or
  // tablet loads finished pieces, which are merged already. ?shapes=own sends each by itself, to compare.
  if (!native && !matchedDraw && !mode && !safe && loadMode === 'full' && !query.has('studyCapture') &&
      query.get('shapes') !== 'own' && drawsSlices(renderer)) {
    const from = performance.now()
    if (query.get('looks') === 'shared') Object.assign(window, { kowloonLooks: shareFinishes(scene) })
    const found = shareShapes(scene)
    if (query.has('stats')) Object.assign(window, { kowloonShapes: { ...found, ms: Math.round(performance.now() - from) } })
  }
  if (native && !safe) {
    progress(86, 'Checking which surfaces are visible...', false)
    await stepsDrawn()
  } else await prepare(86, 'Working out what is in view...')
  // The finished pieces of a phone are only what is seen from near her, so there is hardly anything to skip. On a Mac the
  // check took 7 to 15 ms a frame and left out nothing (2026-12-26). ?occlusion=on keeps it, to compare.
  if (scene.userData.readyMade && hide !== 'on') useOcclusion(null)
  if (!mode) batchVisibility(scene, camera)
  // Unload hidden storeys or distant parts when the player chose a lighter loading mode.
  const streaming = !mode && !scene.userData.readyMade && loadMode !== 'full' && !query.has('studyCapture')
    ? (await import('../../engine/load-zones')).streamZones(scene, { mode: loadMode, canvas, keepTextures: tier === 'high', ...(await import('../world/kowloon/load-zones')).loadZones() })
    : null
  const walker = scene.userData.walker as T.Object3D | undefined, standing = new T.Vector3()
  // A phone, or a lighter loading mode, keeps full pictures only for the rooms around the player.
  // Elsewhere the rest are finished in the browser's idle time, so no frame pays for a far room.
  const [paintRange, paintDrop] = tier === 'low' || loadMode !== 'full' ? [10, 26] : [10, Infinity]
  if (paintDrop === Infinity) paintWhenIdle()
  const stream = () => {
    streaming?.update(camera.position, walker ? standing.copy(walker.position).setY(walker.position.y + 1) : camera.position)
    updatePaintedMaps(camera.position, paintRange, paintDrop)
  }
  stream()
  if (query.has('stats')) Object.assign(window, { kowloonLoading: streaming?.info, kowloonPainted: paintedMapsInfo })
  const shadersFrom = performance.now()
  // A computer builds every shader on the loading screen, so no frame of play waits for one.
  // A phone builds only those of the first view, further down, to avoid a spike at the start.
  const preload = Boolean(native && desktopReady && scene.userData.readyMade && gpuLens && cardNow && query.get('arrival') === 'preload')
  if (native) {
    progress(94, preload ? 'Loading nearby streets into GPU memory...' : 'Preparing WebGPU shaders...', false)
    stepBegin('shaders', preload ? 'sending nearby pictures to the GPU' : 'checking surface materials')
    await stepsDrawn()
    native.gpu.setRenderTarget(gpuLens?.target ?? null)
    let logged = -1
    try {
      await native.compile(scene, camera, (done, total, pending) => {
        const detail = preload ? 'nearby meshes on the GPU' : done === total && pending
          ? 'waiting for WebGPU to finish compiling' : 'surfaces prepared for WebGPU'
        stepCount('shaders', done, total, detail)
        const tenth = total ? Math.floor(10 * done / total) : 0
        if (logged !== tenth) {
          logged = tenth
          loadStep('WebGPU ' + done + '/' + total + ' ' + detail, false)
        }
      }, preload, pauseMobile)
      stepDone('shaders')
    } finally { native.gpu.setRenderTarget(null) }
  } else if (!safe && !mobile) {
    stepBegin('shaders', 'preparing how each surface is drawn')
    await stepsDrawn()
    // Everything is built and nothing is on the card yet. ?copies=keep leaves the copies, to compare.
    if (loadMode === 'full' && !query.has('studyCapture') && query.get('copies') !== 'keep') {
      // Mid has done this already, in smaller numbers (releaseGeometry).
      if (tier === 'high') dropSentBatches(scene)
      const freed = freeSparePictures(renderer, scene)
      if (query.has('stats')) Object.assign(window, { kowloonFreed: freed })
    }
    progress(96, 'Building shaders...')
    await warm(scene, (ready, of, what) => {
      requireGraphics()
      stepCount('shaders', ready, of, what && 'shader for ' + what)
    })
    requireGraphics()
    // ?order=age is Three.js's own order, to compare.
    if (played && query.get('order') !== 'age') drawByShader(renderer, scene)
    // Models of the far road that arrived meanwhile. Their shaders are not waited for: each object shows when it is ready.
    while (arrive?.()) await new Promise(resolve => setTimeout(resolve))
    if (query.has('stats')) Object.assign(window, { kowloonShaderMs: Math.round(performance.now() - shadersFrom) })
  }
  // At High with full loading it then sends the scene to the graphics card, nearest first, so no frame of
  // play waits for a picture or a mesh the first time it comes into view. It stops after 12 s: a card busy
  // with other work would take minutes, and what is left goes during play as before. ?card=all takes all
  // the time it needs and ?card=later is the old way, to compare.
  if (sendFirst) {
    progress(97, 'Getting the street ready to draw...')
    stepBegin('card', 'sending what is nearest first')
    await new Promise(resolve => setTimeout(resolve, 16))
    const began = performance.now(), forMs = query.get('card') === 'all' ? Infinity : 12000
    requireGraphics()
    const pictures = await ahead?.now(forMs / 2, (sent, of) => stepCount('card', sent, of, 'pictures near you'))
    // Then every shader is used once, as the card finishes its half of the work only at the first use.
    requireGraphics()
    untried = firstDraws(renderer, scene, camera)
    const shaders = untried.left, triedFrom = performance.now()
    await untried.some(forMs, tryOut, (left, what) => stepCount('card', shaders - left, shaders, 'trying out ' + what))
    const tried = { shaders: shaders - untried.left, of: shaders, ms: Math.round(performance.now() - triedFrom) }
    requireGraphics()
    const sent = await sendToCard(renderer, scene, camera.position, Math.max(3000, forMs - (performance.now() - began)), world => withoutFetching(() => draw(world)),
      (sent, of) => stepCount('card', sent, of))
    if (query.has('stats')) Object.assign(window, { kowloonSent: { ...sent, ahead: pictures, tried } })
  }
  // On Mid the shaders alone are tried out, nearest first. The rest follow while the player stands still.
  if (tryShaders) {
    untried = firstDraws(renderer, scene, camera)
    const of = untried.left
    stepBegin('card')
    await untried.some(10000, tryOut, (left, what) => {
      progress(97, 'Trying out shaders...')
      stepCount('card', of - left, of, 'trying out ' + what)
    })
    if (query.has('stats')) Object.assign(window, { kowloonUntried: untried })
  }
  if (safe && !native && !mode && !query.has('studyCapture')) {
    stepBegin('card', 'getting what you can see ready to draw')
    // The shaders of what she sees and of what is near are handed over together, as the card builds them side by side. One
    // view after another built them one at a time, and those around the corner only when she got there. The rest is built
    // when it comes into view (engine/shader-wait.ts), as all of them would take a phone a minute longer.
    const waits = query.get('shaderwait') !== 'off', near = Number(query.get('near') ?? 6)
    if (waits) await warm(scene, (ready, of, what) => {
      progress(88, 'Building shaders...')
      stepCount('card', ready, of, what && 'shader for ' + what)
    }, soonSeen(camera, near))
    let most = 0
    const sent = await prepareView(renderer, scene, camera, (value, message) => {
      progress(value, message)
      // How many objects of the first view still wait. Known once the first pass has been drawn.
      const left = Number(scene.userData.waitingMeshes) || 0
      most = Math.max(most, left)
      if (most) stepCount('card', most - left, most)
    }, pauseMobile ? 16 : fallback ? 48 : 72,
      () => adaptive && (adaptive.ratio < 1 || adaptive.ratio > 1.25) ? 24 : 40, meshLimit,
      waits ? shaderWait(scene, camera) : undefined, pauseMobile && (() => pauseMobile(true)))
    if (most) stepCount('card', most, most)
    // ?covered=draw draws what stands behind walls as well, to compare.
    if (scene.userData.readyMade && laterAreas && query.get('covered') !== 'draw')
      hideCovered(scene, camera, laterAreas, sent, tier === 'low')
    // Those that are near but behind her are used once too, as the card finishes its half of the work only then.
    if (waits) await firstDraws(renderer, scene, camera, soonSeen(camera, near)).some(15000, tryOut)
    if ((!query.get('start') || query.get('start') === 'arrival') && !renderer.getContext().isContextLost()) {
      progress(98, 'Preparing alley materials...')
      const { starts } = await import('../world/kowloon/starts')
      const alley = camera.clone(false)
      alley.position.set(starts.alley.x, 1.6, starts.alley.z + 2)
      alley.rotation.set(-.12, starts.alley.yaw, 0)
      alley.far = 18
      alley.updateProjectionMatrix()
      if (pauseMobile) await shadersReady(renderer, scene, alley, null, undefined, soonSeen(alley, near), pauseMobile)
      else await warmShaders(renderer, scene, alley)
    }
  }
  if (native && scene.userData.readyMade && laterAreas && query.get('covered') !== 'draw') {
    const defer = preload && query.get('wait') !== 'off'
    hideCovered(scene, camera, laterAreas, native.arrivals.sent, true, defer)
    // The first picture and reflections also visit rooms behind the street.
    // Apply the same shader budget here as on the first playable frame.
    if (defer) native.arrivals.play()
  }
  if (pictures) {
    // Draw the first view behind the loading screen, so that it asks for its pictures, and wait for them.
    progress(98, 'Loading the pictures in view...')
    stepBegin('pictures', 'fetching the pictures you will see first')
    if (!safe) draw(scene)
    await picturesArrived(8000, (here, of) => stepCount('pictures', here, of))
    stepDone('pictures')
    if (query.has('stats')) Object.assign(window, { kowloonPictures: pictureInfo })
  }
  // What does not move is not worked out again each frame. ?rest=off works everything out, to compare.
  if (!matchedDraw && !mode && !query.has('studyCapture') && query.get('rest') !== 'off') restScene(scene, !native)
  progress(99, 'Drawing the street...')
  if (native && desktopReady && scene.userData.readyMade && query.get('firstView') !== 'off') {
    // Submit the first real view, including postprocessing, while the loading screen is still shown.
    progress(99, 'Loading the first street view into GPU memory...')
    await stepsDrawn()
    const began = performance.now()
    draw(scene)
    await native.gpu.waitForGPU()
    if (timings) Object.assign(window, { kowloonFirstViewMs: performance.now() - began })
  }
  requireGraphics()
  mark('shaders')
  // A study uses the same scene and lens but never enters the animation loop.
  if (import.meta.env.DEV && query.has('studyCapture')) {
    await (await import('../materials/scans')).scansReady()
    const { switchRooms } = await import('../world/kowloon/buildings/mei-building')
    Object.assign(window, {
      renderStudy() {
        if (renderer.getContext().isContextLost()) throw Error('Lost study context')
        ;(window as any).__shot(camera, scene)
        // Light the room the camera stands in, as Mei walking there would.
        switchRooms(camera.position.clone().setY(camera.position.y - 1.3), 0, true)
        relight?.(camera)
        draw(scene)
        ready()
        return canvas.toDataURL('image/png')
      },
      // Milliseconds a frame of the current view takes; reading a pixel waits for the GPU.
      timeStudy(frames = 60) {
        const gl = renderer.getContext(), pixel = new Uint8Array(4), wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
        draw(scene)
        wait()
        const start = performance.now()
        for (let i = 0; i < frames; i++) draw(scene)
        wait()
        return (performance.now() - start) / frames
      },
    })
    return
  }
  if (query.has('stats') && (native || matchedDraw)) {
    const { materialCoverage } = await import('./native-renderer')
    Object.assign(window, { kowloonMaterialCoverage: () => ({
      ...materialCoverage(scene), omittedDrawMaterials: native?.omitted.size ?? 0,
    }) })
  }
  // One failed frame must not end the game: Three.js stops drawing for good when an error leaves its loop. The error
  // is noted for the debug report and the next frame is tried. Two seconds of nothing but failures do end it.
  let failedFrames = 0
  const told = new Set<string>()
  function frameFailed(error: unknown) {
    if (++failedFrames > 120) throw error
    const message = String(error)
    if (told.has(message)) return
    told.add(message)
    console.error('A frame failed.', error)
    loadStep('a frame failed: ' + message)
  }
  requireGraphics()
  // Three requests the second frame before it calls us for the first.
  if (native && desktopReady && scene.userData.readyMade) recoverLateFrames(native.gpu)
  await new Promise<void>((resolve, reject) => {
    void activeRenderer.setAnimationLoop((ms) => {
      try {
        requireGraphics()
        frame(ms)
        mark('first frame')
        if (!native && !comparison) measure = stats(renderer, scene)
        // From here on a frame is drawn only when the frame limit says one is due.
        void activeRenderer.setAnimationLoop(now => {
          if (!pace.due(now)) return
          const from = performance.now()
          try {
            frame(now)
            failedFrames = 0
            if (comparison && query.has('stats')) canvas.dispatchEvent(new Event('comparison-frame'))
          } catch (error) {
            frameFailed(error)
          }
          scriptMs = performance.now() - from
          frameDrawn()
        })
        bar.value = 100
        ready()
        if (native && query.get('wait') !== 'off') {
          native.arrivals.play()
          if (desktopReady && scene.userData.readyMade && laterAreas) native.prepareActors(laterAreas, camera)
        }
        loadStep('first frame')
        setInterval(() => { if (!document.hidden) playStep(playState()) }, 5000)
        if (mobile) {
          try { sessionStorage.setItem('startup-stage', 'First frames') } catch { /* Optional. */ }
          crashLog(renderer, camera, tier)
        }
        resolve()
      } catch (error) {
        queueMicrotask(() => { void activeRenderer.setAnimationLoop(null) })
        reject(error)
      }
    })
  })
}
