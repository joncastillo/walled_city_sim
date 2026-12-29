import { Line, Material, Mesh, Points } from 'three'
import type { MeshStandardMaterial, PerspectiveCamera, Scene, ShaderMaterial, WebGLRenderer } from 'three'
import { ACESFilmicToneMapping, PCFShadowMap, WebGPURenderer, type MeshStandardNodeMaterial, type NodeMaterial } from 'three/webgpu'
import { nativeStandIn } from './native-ready'
import { nativeClouds } from './native-clouds'
import { isWetPatch, nativeWetPatch } from './native-wet-patch'
import { prepareWaterFilms } from './native-water-film'
import { isPatched, untranslated, wearPatch } from '../../engine/gpu-shaders'
import { preloadDraws, preloadPictures } from '../../engine/preload-draws'
import { webgpuArrivals } from '../../engine/webgpu-arrivals'
import { webgpuVertices } from '../../engine/webgpu-vertices'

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
  gpu.setRenderObjectFunction((object, scene, camera, geometry, material, group, lights, clip?: Clip, pass?: string | null) => {
    // GLSL materials can have WebGL-only callbacks, including reflector passes.
    if (!supported(material)) {
      omitted.add(material)
      return
    }
    alignVertices(geometry)
    const draw = () => gpu.renderObject(object, scene, camera, geometry, material, group, lights, clip, pass)
    try {
      // Shadows are drawn with one plain finish for all.
      if (scene.overrideMaterial || arrivals.may(object, material, draw)) draw()
    } catch (error) {
      const name = object.name || object.parent?.name || object.type
      throw Error(`WebGPU draw failed for ${name} (${material.name || material.type}): ${String(error)}`, { cause: error })
    }
  })
  async function compile(scene: Scene, camera: PerspectiveCamera, progress?: (sent: number, total: number) => void) {
    check()
    scene.traverse(object => {
      if (object instanceof Mesh || object instanceof Line || object instanceof Points) alignVertices(object.geometry)
    })
    const hidden: Material[] = []
    const materials = sceneMaterials(scene)
    for (const material of materials) {
      if (supported(material) || !material.visible) continue
      hidden.push(material)
      material.visible = false
    }
    try {
      if (progress) {
        await preloadPictures(materials, picture => {
          check()
          gpu.initTexture(picture)
        })
        check()
        await preloadDraws(scene, camera, async () => {
          check()
          await gpu.compileAsync(scene, camera)
          check()
          gpu.render(scene, camera)
        }, progress)
        check()
        await gpu.waitForGPU()
      } else await gpu.compileAsync(scene, camera)
      check()
    } finally {
      for (const material of hidden) material.visible = true
    }
  }
  return { gpu, omitted, untranslated, compile, prepareWaterFilms, arrivals }
}

function sceneMaterials(scene: Scene) {
  const materials = new Set<Material>()
  scene.traverse(object => {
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
