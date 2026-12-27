import type { ShaderMaterial, Texture } from 'three'
import { MeshBasicNodeMaterial } from 'three/webgpu'
import { cameraPosition, float, mix, positionWorld, texture, uniform, uv, vec4 } from 'three/tsl'

type WetPatch = { grain: { value: Texture }, wet: { value: number }, pool: { value: boolean } }

export function nativeWetPatch(source: ShaderMaterial) {
  const values = source.uniforms as WetPatch
  const wet = uniform(0).onRenderUpdate(() => values.wet.value)
  const pool = values.pool.value
  const point = positionWorld
  const noise = texture(values.grain.value, point.xz.mul(.51)).r
  const dips = texture(values.grain.value, point.xz.mul(.18)).r.add(noise.mul(.3)).smoothstep(.27, .63)
  const centered = uv().mul(2).sub(1)
  const edge = pool ? centered.length() : centered.x.abs().max(centered.y.abs())
  const sink = pool ? wet.oneMinus().mul(.14) : float(0)
  const basin = edge.add(noise.sub(.5).mul(.32)).add(sink).smoothstep(.58, .97).oneMinus()
  const grazing = cameraPosition.sub(point).normalize().y.abs().oneMinus().pow(4)
  const absorption = mix(.12, .31, dips).mul(grazing.mul(.65).oneMinus())
  const node = new MeshBasicNodeMaterial({ transparent: source.transparent, depthWrite: source.depthWrite })
  node.fragmentNode = vec4(0, 0, 0, wet.mul(basin).mul(absorption))
  return node
}
