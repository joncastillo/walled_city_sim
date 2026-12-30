import { Line, Material, Mesh, Points } from 'three'
import type { MeshStandardMaterial, PerspectiveCamera, PointLight, Scene, ShaderMaterial, WebGLRenderer } from 'three'
import { pointShadow } from 'three/tsl'
import { ACESFilmicToneMapping, PCFShadowMap, WebGPURenderer, type MeshStandardNodeMaterial, type NodeMaterial } from 'three/webgpu'
import { nativeStandIn } from './native-ready'
import { nativeClouds } from './native-clouds'
import { isWetPatch, nativeWetPatch } from './native-wet-patch'
import { prepareReflections } from './native-water-film'
import { isPatched, untranslated, wearPatch } from '../../engine/gpu-shaders'
import { preloadDraws, preloadPictures } from '../../engine/preload-draws'
import { releaseUploadedPicture } from '../../engine/ready-made/unpack'
import { webgpuArrivals } from '../../engine/webgpu-arrivals'
import { reflectionCamera } from '../../engine/batch-visibility'
import { shareBatchArrays } from '../../engine/release-geometry'
import { webgpuVertices } from '../../engine/webgpu-vertices'
import { compileInTurns, type CompileProgress } from '../../engine/webgpu-compile'
import { handOver, usePointShadowAtlas } from '../../engine/three-internals'
import { actorShaders } from '../../engine/actor-shaders'

export async function nativeRenderer(canvas: HTMLCanvasElement, antialias: boolean, lost: (reason: string) => void) {
  if (!navigator.gpu) throw Error('This browser does not expose WebGPU.')
  const gpu = new WebGPURenderer({ canvas, antialias, powerPreference: 'high-performance' })
  await gpu.init()
  if (!('isWebGPUBackend' in gpu.backend)) {
    gpu.dispose()
    throw Error('WebGPU initialization failed. This mode requires a native WebGPU backend.')
  }
  let interrupted = false
  const check = () => { if (interrupted) throw Error('WebGPU device lost during startup') }
  gpu.onDeviceLost = info => {
    interrupted = true
    void gpu.setAnimationLoop(null)
    lost([info.reason, info.message].filter(Boolean).join(' '))
  }
  gpu.shadowMap.type = PCFShadowMap
  const convert = gpu.library.fromMaterial.bind(gpu.library)
  gpu.library.fromMaterial = material => {
    if (material.userData.nativeClouds) return nativeClouds(material as ShaderMaterial)
    const node = convert(material) as NodeMaterial | null
    if (!node) return node
    if (isWetPatch(material)) return nativeWetPatch(material, node as MeshStandardNodeMaterial)
    nativeStandIn(node, material)
    if (isPatched(material) && !material.userData.standIn) wearPatch(node, material)
    return node
  }
  const omitted = new Set<Material>()
  const alignVertices = webgpuVertices(), arrivals = webgpuArrivals(gpu)
  const supported = (material: Material) => material.userData.nativeClouds ||
    ('isNodeMaterial' in material) || !!gpu.library.getMaterialNodeClass(material.type)
  type Clip = Parameters<typeof gpu.renderObject>[7]
  let actors: ReturnType<typeof actorShaders> | undefined, player: PerspectiveCamera | undefined, warmed = -1
  function prepareActors(areas: import('three').Object3D, camera: PerspectiveCamera) {
    actors = actorShaders(areas)
    player = camera
  }
  gpu.setRenderObjectFunction((object, scene, camera, geometry, material, group, lights, clip?: Clip, pass?: string | null) => {
    // GLSL materials can have WebGL-only callbacks, including reflector passes.
    if (!supported(material)) {
      omitted.add(material)
      return
    }
    alignVertices(geometry)
    try {
      // Shadows are drawn with one plain finish for all.
      if (scene.overrideMaterial || arrivals.drawn(object, material) || arrivals.may(object, material,
          () => gpu.renderObject(object, scene, camera, geometry, material, group, lights, clip, pass), reflectionCamera(camera))) {
        gpu.renderObject(object, scene, camera, geometry, material, group, lights, clip, pass)
      }
      // Use the player's actual lighting and render target. Never warm a shadow or mirror variant here.
      if (actors && camera === player && warmed !== gpu.info.frame && !scene.overrideMaterial && !pass && !group) {
        warmed = gpu.info.frame
        actors(gpu.info.frame, arrivals.sent, (mesh, finish) => {
          if (!supported(finish)) return
          alignVertices(mesh.geometry)
          const failed = (error: unknown) => console.warn('Actor shader preparation failed', mesh.name, error)
          try {
            void handOver(gpu, () => gpu.renderObject(mesh, scene, camera, mesh.geometry, finish, group, lights, clip))
              .catch(failed)
          } catch (error) { failed(error) }
        })
      }
    } catch (error) {
      const name = object.name || object.parent?.name || object.type
      throw Error(`WebGPU draw failed for ${name} (${material.name || material.type}): ${String(error)}`, { cause: error })
    }
  })
  async function compile(scene: Scene, camera: PerspectiveCamera, progress: CompileProgress = () => {}, preload = false,
    pause?: () => Promise<void>) {
    check()
    const hidden: Material[] = []
    const materials = sceneMaterials(scene, alignVertices)
    for (const material of materials) {
      if (supported(material) || !material.visible) continue
      hidden.push(material)
      material.visible = false
    }
    try {
      if (preload) {
        const street = scene.getObjectByName('later-areas')
        if (street) await shareBatchArrays(street)
        await preloadPictures(materials, picture => {
          check()
          gpu.initTexture(picture)
          releaseUploadedPicture(picture)
        })
        check()
        await preloadDraws(scene, camera, async () => {
          check()
          // Even a small group of new finishes can take seconds to compile.
          // Yield within it while keeping the outer progress count in meshes.
          await compileInTurns(gpu, () => gpu.compileAsync(scene, camera), () => {}, check)
          check()
          gpu.render(scene, camera)
        }, (done, total) => progress(done, total, 0))
        check()
        await gpu.waitForGPU()
      } else await compileInTurns(gpu, () => gpu.compileAsync(scene, camera), progress, check, pause, pause ? 5 : 10)
      check()
    } finally {
      for (const material of hidden) material.visible = true
    }
  }
  const fixtureShadow = (light: PointLight) => usePointShadowAtlas(light, pointShadow(light))
  return { gpu, omitted, untranslated, compile, prepareReflections, arrivals, fixtureShadow, prepareActors }
}

function sceneMaterials(scene: Scene, align?: ReturnType<typeof webgpuVertices>) {
  const materials = new Set<Material>()
  scene.traverse(object => {
    if (align && (object instanceof Mesh || object instanceof Line || object instanceof Points)) align(object.geometry)
    if (!('material' in object)) return
    const material = object.material
    if (Array.isArray(material)) material.forEach(item => materials.add(item))
    else if (material instanceof Material) materials.add(material)
  })
  return materials
}

export function materialCoverage(scene: Scene) {
  const materials = sceneMaterials(scene)
  let baked = 0, glsl = 0, patched = 0
  const unfinished = new Map<string, number>()
  for (const material of materials) {
    if ((material as MeshStandardMaterial).lightMap) baked++
    if (isPatched(material)) patched++
    if (!('isShaderMaterial' in material)) continue
    glsl++
    const key = material.name || material.type
    if (!material.userData.nativeClouds) unfinished.set(key, (unfinished.get(key) ?? 0) + 1)
  }
  for (const [name, why] of untranslated) unfinished.set(name + ': ' + why, 1)
  return { materials: materials.size, baked, glsl, patched, unfinished: Object.fromEntries(unfinished) }
}

// A shared direct draw mode for initial backend measurements. The original High
// pipeline also has depth-based corner shading and an RGB exposure curve.
export function directDraw(renderer: WebGPURenderer | WebGLRenderer, camera: PerspectiveCamera) {
  renderer.toneMapping = ACESFilmicToneMapping
  return (scene: Scene) => {
    renderer.toneMappingExposure = scene.userData.exposure ?? 1.5
    renderer.render(scene, camera)
  }
}
