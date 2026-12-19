import { configureTextures, tier } from '../engine/quality'
import { fitTextures, releaseBitmaps } from '../engine/phone-textures'
import { fitViewport } from './viewport'
import * as T from 'three'
import { mobileLights } from '../engine/mobile-lights'
import { crashLog } from '../engine/crash-log'

const canvas = document.querySelector('canvas')!
const renderer = new T.WebGLRenderer({ canvas, antialias: true })
const ready = configureTextures(renderer.getContext() as WebGL2RenderingContext)
const mobile = matchMedia('(pointer:coarse)').matches || tier === 'low'
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(68, 1, 0.035, 70)
fitViewport(renderer,camera,mobile)

export async function start() {
  const query = new URLSearchParams(location.search)
  // The traced north block is the default. ?area=lane or any ?start= opens the old lane.
  const mode = query.get('preview') ?? (query.get('area') === 'lane' || query.has('start') ? null : 'block')
  // The block gets corner shading, filmic exposure and sun shadows on High. ?light=flat shows it without them.
  const blockLit = mode === 'block' && tier === 'high' && query.get('light') !== 'flat'
  const cinematic = (!mode || mode === 'facade' || blockLit) && !mobile && renderer.extensions.has('EXT_color_buffer_float')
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
    : mode === 'pipe'
            ? (await import('../components/plumbing/pipe/preview')).preview(scene, camera, canvas)
            : await (await import('./explore')).explore(scene, camera, canvas, mobile)
  const relight = mobile ? mobileLights(scene) : null
  let previous = 0
  function frame(ms: number) {
    tick(ms / 1000, Math.min(0.05, (ms - previous) / 1000))
    previous = ms
    if (relight) {
      const far = canvas.hasAttribute('data-orbit') || camera.position.y > 12 ? 70 : tier === 'low' ? 17 : 32
      if (camera.far !== far) {
        camera.far = far
        camera.updateProjectionMatrix()
      }
      relight(camera)
    }
    draw(scene)
  }
  // Compile all shaders side by side. Drawing first would compile them one at a time.
  tick(0, 0)
  relight?.(camera)
  if (tier !== 'high') fitTextures(scene, tier === 'low' ? 512 : 1024)
  await warm(scene)
  await new Promise<void>((resolve, reject) => {
    renderer.setAnimationLoop((ms) => {
      try {
        frame(ms)
        renderer.setAnimationLoop(frame)
        ready()
        if (mobile) crashLog(renderer, camera, tier)
        if (tier === 'low') setInterval(() => releaseBitmaps(scene, renderer), 6000)
        resolve()
      } catch (error) {
        queueMicrotask(() => renderer.setAnimationLoop(null))
        reject(error)
      }
    })
  })
}
