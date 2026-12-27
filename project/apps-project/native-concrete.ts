import type { MeshStandardMaterial } from 'three'
import type { MeshStandardNodeMaterial } from 'three/webgpu'
import {
  diffuseColor, float, materialNormal, materialRoughness, mix, normalViewGeometry, texture, uniform, uv, vec2, vec3,
} from 'three/tsl'
import { concreteRepairMask } from '../materials/patches'
import { depressions, rainFilm } from '../materials/pools'

export function nativeConcrete(node: MeshStandardNodeMaterial, source: MeshStandardMaterial) {
  const rain = source.userData.rainConcrete as { repeat: number, shine: number } | undefined
  const repairs = source.userData.concreteRepairs
  if (!source.map || (!rain && !repairs)) return
  if (source.map.matrixAutoUpdate) source.map.updateMatrix()
  const at = uniform(source.map.matrix).mul(vec3(uv(source.map.channel), 1)).xy
  let normal = vec3(node.normalNode ?? materialNormal)

  let brightness = float(1).toFloat()
  if (repairs) {
    const along = at.y.mul(.48)
    const rough = source.roughnessMap ? texture(source.roughnessMap, at.mul(.8)).g.mul(.04) : 0
    const course = vec2(at.x.mul(.96).add(along.mul(4).sin().mul(.12)).add(rough), along)
    const depth = texture(concreteRepairMask(), course).r
    brightness = depth.sub(.69).mul(1.96).add(1).clamp(.16, 1.65)
    const slope = vec2(depth.dFdx(), depth.dFdy()).mul(-1.15).clamp(-.26, .26)
    normal = normal.add(vec3(slope, 0)).normalize()
  }
  if (rain) {
    const level = uniform(0).onRenderUpdate(() => rainFilm.value)
    const hollow = texture(depressions(), at.div(vec2(1, rain.repeat))).r
    const damp = hollow.smoothstep(.32, .65).mul(level)
    const pool = hollow.smoothstep(.545, .60).mul(level)
    brightness = brightness.mul(damp.mul(-.47).add(1))
    node.roughnessNode = mix(mix(node.roughnessNode ?? materialRoughness, .32, damp), .115, pool)
    normal = mix(normal, normalViewGeometry, pool.mul(.91)).normalize()
  }
  node.normalNode = normal
  const previous = node.setupVariants.bind(node)
  node.setupVariants = builder => {
    diffuseColor.rgb.mulAssign(brightness)
    previous(builder)
  }
}
