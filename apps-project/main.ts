import { wingVisibility } from '../world/kowloon/kwong-ming/wing-on/visibility'
import { prepareView } from '../engine/phone-start'
import { batchVisibility } from '../engine/batch-visibility'
import { entities } from '../engine/entities'
import { configureTextures, startsLow, tier } from '../engine/quality'
import { releaseGeometry } from '../engine/release-geometry'
import { fitTextures, releaseBitmaps } from '../engine/phone-textures'
import { fitViewport } from '../apps/viewport'
import * as T from 'three'
import { mobileLights } from '../engine/mobile-lights'
import { crashLog } from '../engine/crash-log'
import { mark, stats } from '../engine-project/perf'

const canvas = document.querySelector('canvas')!
// Recovery uses a single sample per pixel to leave more graphics memory for the street.
const safe = new URLSearchParams(location.search).get('safe') === '1'
const recovering = new URLSearchParams(location.search).has('graphics-retry')
const renderer = new T.WebGLRenderer({ canvas, antialias: !recovering && !startsLow() })
// Reading back each shader's log stalls the first frame, so only development checks it.
// ?stats skips it as well, so measured loads match the live site.
renderer.debug.checkShaderErrors = import.meta.env.DEV && !new URLSearchParams(location.search).has('stats')
const ready = configureTextures(renderer.getContext() as WebGL2RenderingContext)
const mobile = matchMedia('(pointer:coarse)').matches || tier === 'low'
const scene = new T.Scene()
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
// Bound the total pixel count on large displays and after rotation.
const phone = tier === 'low' && (safe || matchMedia('(pointer: coarse)').matches)
const ratio = phone || tier === 'mid' ? Math.min(devicePixelRatio, 1.25) : tier === 'low' ? .75 : undefined
fitViewport(renderer, camera, mobile, undefined, ratio, phone ? 560000 : new URLSearchParams(location.search).has('preview') ? undefined : 2560000)

function setupControlsPanel() {
  const toggle=document.querySelector<HTMLButtonElement>('#controls-toggle')!
  // On a desktop the panel starts open, on a phone it starts closed. Either can be hidden.
  if(!matchMedia('(pointer: coarse), (max-width: 600px)').matches){
    toggle.setAttribute('aria-expanded','true')
    toggle.textContent='Hide panel'
  }
  toggle.onclick=()=>{
    const open=toggle.getAttribute('aria-expanded')!=='true'
    toggle.setAttribute('aria-expanded',String(open))
    toggle.textContent=open?(matchMedia('(pointer: coarse), (max-width: 600px)').matches?'Close':'Hide panel'):'Controls'
  }
}
setupControlsPanel()

export async function start() {
  const bar = document.querySelector<HTMLProgressElement>('#startup progress')!
  const label = document.querySelector<HTMLElement>('#startup span')!
  function progress(value: number, message: string) {
    bar.value = value
    label.textContent = safe ? 'Lighter graphics - ' + message : message
    if (mobile) {
      try { sessionStorage.setItem('startup-stage', message) } catch { /* Storage may be blocked. */ }
    }
  }
  progress(5, 'Loading street assets...')
  mark('code')
  const query = new URLSearchParams(location.search)
  // The original lane is the default. The traced north block opens with ?preview=block.
  const mode = query.get('preview')
  // The block gets corner shading, filmic exposure and sun shadows on High. ?light=flat shows it without them.
  const blockLit = mode === 'block' && tier === 'high' && query.get('light') !== 'flat'
  const cinematic = (!mode || mode === 'facade' || blockLit) && tier === 'high' && !mobile && renderer.extensions.has('EXT_color_buffer_float')
  renderer.shadowMap.enabled = cinematic
  renderer.shadowMap.type = T.PCFShadowMap
  const { draw, warm } = cinematic
    ? (await import('../engine/lens')).lens(renderer, camera)
    : { draw: (world: T.Scene) => renderer.render(world, camera), warm: (world: T.Scene) => renderer.compileAsync(world, camera) }
  const tick =
    mode === 'rubber' ? (await import('../world/kowloon/lung-chun-back/rubber/preview')).preview(scene, camera, canvas)
    : mode === 'plastic-chair' ? (await import('../components/household/plastic-chair/preview')).preview(scene,camera)
    : mode === 'water-can' ? await (await import('../components/household/water-can/preview')).preview(scene,camera)
    : mode === 'broom' ? (await import('../components/household/broom/preview')).preview(scene,camera)
    : mode === 'fan' ? (await import('../components/household/wall-fan/preview')).preview(scene, camera)
    : mode === 'notice' ? (await import('../components/signs/notice/preview')).preview(scene, camera)
    : mode === 'taxi' ? (await import('../components/vehicles/taxi/preview')).preview(scene, camera)
    : mode === 'staff' ? await (await import('../components/characters/worker/preview')).preview(scene,camera,canvas)
    : mode === 'mei'
      ? await (await import('../components/characters/mei/preview')).preview(scene, camera, canvas)
        : mode === 'sign'
          ? (await import('../components/signs/enamel/preview')).preview(scene, camera)
          : mode === 'block' ? await (await import('../world/kowloon/north-block/preview')).preview(scene, camera, canvas)
    : mode === 'street' ? (await import('../world/kowloon/kwong-ming/workshop/rebuild/walk')).rebuilt(scene, camera, canvas)
    : mode === 'plan' ? (await import('../world/kowloon/kwong-ming/workshop/graybox/preview')).preview(scene, camera, canvas)
    : mode === 'pipe'
            ? (await import('../components/plumbing/pipe/preview')).preview(scene, camera, canvas)
            : await (await import('./explore')).explore(scene, camera, canvas, mobile, progress)
  progress(80, 'Preparing street graphics...')
  await new Promise(resolve => setTimeout(resolve, 16))
  mark('scene')
  const relight = mobile || mode === 'block' ? mobileLights(scene, safe ? 3 : tier === 'low' ? 5 : mobile ? 9 : 16) : null
  const cleanTextures = tier === 'low' ? releaseBitmaps(scene, renderer) : null
  let previous = 0, measure: ReturnType<typeof stats> = null
  function frame(ms: number) {
    tick(ms / 1000, Math.min(0.05, (ms - previous) / 1000))
    previous = ms
    relight?.(camera)
    // Capture scripts may hold the camera for a study view. Dev server only.
    if (import.meta.env.DEV) (window as any).__shot?.(camera, scene)
    draw(scene)
    cleanTextures?.(ms)
    measure?.()
  }
  // Compile all shaders side by side. Drawing first would compile them one at a time.
  tick(0, 0)
  relight?.(camera)
  if (tier !== 'high') fitTextures(scene, tier === 'low' ? 512 : 1024, safe)
  mark('resize')
  if (tier !== 'high') releaseGeometry(scene, safe)
  if (!mode) batchVisibility(scene, wingVisibility())
  // On phones compile the visible scene first to avoid a startup spike.
  if (!safe && !mobile) await warm(scene)
  if (safe && !mode && !query.has('studyCapture')) await prepareView(renderer, scene, camera, progress)
  progress(99, 'Drawing the street...')
  mark('shaders')
  // A study uses the same scene and lens but never enters the animation loop.
  if (import.meta.env.DEV && query.has('studyCapture')) {
    await (await import('../materials/scans')).scansReady()
    Object.assign(window, {
      renderStudy() {
        if (renderer.getContext().isContextLost()) throw Error('Lost study context')
        ;(window as any).__shot(camera, scene)
        relight?.(camera)
        draw(scene)
        ready()
        return canvas.toDataURL('image/png')
      },
    })
    return
  }
  await new Promise<void>((resolve, reject) => {
    renderer.setAnimationLoop((ms) => {
      try {
        frame(ms)
        mark('first frame')
        measure = stats(renderer, scene)
        renderer.setAnimationLoop(frame)
        bar.value = 100
        ready()
        if (mobile) {
          try { sessionStorage.setItem('startup-stage', 'First frames') } catch { /* Optional. */ }
          crashLog(renderer, camera, tier)
        }
        resolve()
      } catch (error) {
        queueMicrotask(() => renderer.setAnimationLoop(null))
        reject(error)
      }
    })
  })
}
