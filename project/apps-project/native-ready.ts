import type { Material, MeshStandardMaterial } from 'three'
import type { MeshStandardNodeMaterial, NodeMaterial } from 'three/webgpu'
import { Fn, attribute, cameraProjectionMatrix, diffuseColor, float, positionView, texture, varying, vec4 } from 'three/tsl'

// The street made ahead (engine/ready-made/) on WebGPU. Its pieces carry their WebGL shader as text, which cannot run
// here. What stands in for them until they arrive is drawn the same as there.
const standsIn = (material: Material) => material.userData.standIn as 'boxes' | 'street' | undefined

// As engine/farther.ts: drawn where it is, but hidden by anything up to 'metres' behind it.
const farther = (metres: ReturnType<typeof float>) => Fn(() => {
  const at = cameraProjectionMatrix.mul(vec4(positionView, 1)).toVar()
  const longer = metres.div(positionView.length().max(metres)).add(1)
  const behind = cameraProjectionMatrix.mul(vec4(positionView.mul(longer), 1)).toVar()
  return vec4(at.xy, behind.z.div(behind.w).mul(at.w), at.w)
})()

export function nativeStandIn(node: NodeMaterial, material: Material) {
  const kind = standsIn(material)
  if (!kind) return
  // Every lit material reads this node, but the type list has it for the standard one only.
  const lit = node as MeshStandardNodeMaterial
  if (kind === 'boxes') {
    lit.vertexNode = farther(float(attribute('back', 'float')).max(.0001))
    lit.emissiveNode = diffuseColor.rgb.mul(varying(attribute('glow', 'float')))
  } else {
    lit.vertexNode = farther(float(.15))
    // The light goes up to 4, in finer steps where it is dark.
    const baked = texture((material as MeshStandardMaterial).emissiveMap!).rgb
    lit.emissiveNode = baked.mul(baked).mul(4)
  }
}

// Whether a finish takes its light from the bake alone (engine/lighting/surface-bake.ts). A piece of the street has
// another key, so its shader text tells.
const known = new WeakMap<Material, boolean>()
export function onlyBaked(material: Material) {
  if (!(material as MeshStandardMaterial).lightMap) return false
  const key = material.customProgramCacheKey()
  if (key.endsWith('-surface-bake')) return true
  if (!key.startsWith('ready-')) return false
  let is = known.get(material)
  if (is === undefined) {
    const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' }
    material.onBeforeCompile(shader as never, undefined as never)
    known.set(material, is = shader.fragmentShader.includes('irradiance = lightMapIrradiance'))
  }
  return is
}
