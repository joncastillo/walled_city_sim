import { Line, Material, Mesh, Points } from 'three'
import type { MeshStandardMaterial, PerspectiveCamera, Scene, ShaderMaterial, WebGLRenderer } from 'three'
import { ACESFilmicToneMapping, PCFShadowMap, WebGPURenderer, type MeshStandardNodeMaterial, type NodeMaterial } from 'three/webgpu'
import { materialLightMap, nodeObject, vec3 } from 'three/tsl'
import { nativeMaterial } from './native-materials'
import { nativeStandIn, onlyBaked } from './native-ready'
import { nativeClouds } from './native-clouds'
import { isWetPatch, nativeWetPatch } from './native-wet-patch'
import { prepareWaterFilms } from './native-water-film'
import { isPatched, untranslated, wearPatch } from '../../engine/gpu-shaders'
import { webgpuVertices } from '../../engine/webgpu-vertices'
import type { LightingContext } from 'three/src/nodes/lighting/LightingContextNode.js'

export async function nativeRenderer(canvas: HTMLCanvasElement, antialias: boolean) {
  if (!navigator.gpu) throw Error('This browser does not expose WebGPU.')
  const gpu = new WebGPURenderer({ canvas, antialias, powerPreference: 'high-performance' })
  await gpu.init()
  if (!('isWebGPUBackend' in gpu.backend)) {
    gpu.dispose()
    throw Error('WebGPU initialization failed. This mode requires a native WebGPU backend.')
  }
  gpu.onDeviceLost = info => {
    void gpu.setAnimationLoop(null)
    const startup = document.querySelector<HTMLElement>('#startup')!
    startup.hidden = false
    startup.textContent = 'WebGPU device lost. ' + info.message
    startup.dataset.rendererError = info.message || 'Device lost'
  }
  gpu.shadowMap.type = PCFShadowMap
  const convert = gpu.library.fromMaterial.bind(gpu.library)
  gpu.library.fromMaterial = material => {
    if (material.userData.nativeClouds) return nativeClouds(material as ShaderMaterial)
    const node = convert(material) as NodeMaterial | null
    const baked = material as MeshStandardMaterial
    if (!node) return node
    if (isWetPatch(material)) return nativeWetPatch(material, node as MeshStandardNodeMaterial)
    nativeStandIn(node, material)
    if (isPatched(material) && !material.userData.standIn) wearPatch(node, material)
    else nativeMaterial(node, baked)
    if (!onlyBaked(material)) return node
    const lightingModel = node.setupLightingModel.bind(node)
    node.setupLightingModel = () => {
      const model = lightingModel()
      if (!model) return model
      const indirect = model.indirect.bind(model)
      model.indirect = builder => {
        const { reflectedLight, irradiance, iblIrradiance } = (builder as unknown as { context: LightingContext }).context
        nodeObject(reflectedLight.directDiffuse).assign(vec3(0))
        nodeObject(irradiance).assign(materialLightMap)
        nodeObject(iblIrradiance).assign(vec3(0))
        indirect(builder)
      }
      return model
    }
    return node
  }
  const omitted = new Set<Material>()
  const alignVertices = webgpuVertices()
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
    try {
      gpu.renderObject(object, scene, camera, geometry, material, group, lights, clip, pass)
    } catch (error) {
      const name = object.name || object.parent?.name || object.type
      throw Error(`WebGPU draw failed for ${name} (${material.name || material.type}): ${String(error)}`, { cause: error })
    }
  })
  async function compile(scene: Scene, camera: PerspectiveCamera) {
    scene.traverse(object => {
      if (object instanceof Mesh || object instanceof Line || object instanceof Points) alignVertices(object.geometry)
    })
    const hidden: Material[] = []
    for (const material of sceneMaterials(scene)) {
      if (supported(material) || !material.visible) continue
      hidden.push(material)
      material.visible = false
    }
    try { await gpu.compileAsync(scene, camera) } finally {
      for (const material of hidden) material.visible = true
    }
  }
  return { gpu, omitted, untranslated, compile, prepareWaterFilms }
}

const stockHook = Material.prototype.onBeforeCompile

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
  const count = (key: string) => unfinished.set(key, (unfinished.get(key) ?? 0) + 1)
  for (const material of materials) {
    if ((material as MeshStandardMaterial).lightMap) baked++
    if ('isShaderMaterial' in material) {
      glsl++
      if (!material.userData.nativeClouds) count(material.name || material.type)
      continue
    }
    if (material.onBeforeCompile === stockHook || isWetPatch(material)) continue
    let key = material.customProgramCacheKey().replace(/-surface-bake$/, '').replace(/lane-(?:ground|walls)$/, '')
    if (material.userData.glowInColour) key = key.replace(/^glow-in-colour/, '')
    if (key === stockHook.toString() || key === 'stove-steam' ||
        (material.userData.libraryWear && /^b1-library-[\w-]+$/.test(key))) continue
    patched++
    count(key.length < 90 ? key : material.name || material.type + ' shader patch')
  }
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
