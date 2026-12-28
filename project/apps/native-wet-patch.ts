import { Color, type Fog, type FogExp2, type Material } from 'three'
import type { MeshStandardNodeMaterial, Node } from 'three/webgpu'
import {
  cameraPosition, cameraViewMatrix, float, mix, output, positionView, positionWorld, texture, uniform, uv, vec2, vec3, vec4,
  type ShaderNodeObject,
} from 'three/tsl'
import { wetPatches } from '../components/weather/rain/wet-patch'

export const isWetPatch = (material: Material) => wetPatches.has(material)

type Value = ShaderNodeObject<Node>

// One drop to a cell, spreading as a ring that dies away. Returns the slope it gives the water.
function dropRing(p: Value, clock: Value) {
  const h = p.floor().dot(vec2(12.9898, 78.233)).sin().mul(43758.5453).fract()
  const age = clock.mul(1.6).add(h).fract()
  const middle = vec2(h.mul(13.7).fract(), h.mul(71.3).fract()).sub(.5).mul(.24)
  const d = p.fract().sub(.5).sub(middle)
  const r = d.length().add(1e-4)
  const x = r.sub(age.mul(.34)).mul(38)
  const left = age.oneMinus()
  return d.div(r).mul(x.sin()).mul(x.mul(x).mul(-.12).exp()).mul(left).mul(left)
}

// The wet ground of components/weather/rain/wet-patch.ts, step for step. Keep the two alike.
export function nativeWetPatch(source: Material, node: MeshStandardNodeMaterial) {
  const values = wetPatches.get(source)!
  const wet = uniform(0).onRenderUpdate(() => values.wet.value)
  const falling = uniform(0).onRenderUpdate(() => values.falling.value)
  const clock = float(uniform(0).onRenderUpdate(() => values.rippleTime.value))
  const grain = (at: Value) => texture(values.wetGrain.value, at).r
  const half = values.halfSize.value, pool = values.pool.value

  const ground = positionWorld.xz
  const broad = grain(ground.mul(.083)), fine = grain(ground.mul(.91))
  // GLSL counts matrices by column: mat2(.8, .6, -.6, .8) * ground.
  const turned = vec2(ground.x.mul(.8).sub(ground.y.mul(.6)), ground.x.mul(.6).add(ground.y.mul(.8)))
  const middle = grain(turned.mul(.237).add(.37))
  const centred = uv().mul(2).sub(1)
  const inside = centred.abs().oneMinus().mul(vec2(half.x, half.y))
  const longSide = half.x < half.y ? inside.x : inside.y
  const level = broad.mul(.62).add(middle.mul(.38)).add(fine.sub(.5).mul(.09))
    .add(longSide.smoothstep(.12, .75).oneMinus().mul(.07))
  const edge = pool ? centred.length().add(fine.sub(.5).mul(.45)).smoothstep(.58, .97).oneMinus()
    : inside.x.min(inside.y).add(fine.sub(.5).mul(.3)).smoothstep(.02, .3)
  const blur = level.fwidth()
  const soakAt = mix(.64, .48, wet), poolAt = mix(.72, .572, wet)
  const soaked = level.smoothstep(soakAt.sub(.045).sub(blur), soakAt.add(.035).add(blur))
  const water = level.smoothstep(poolAt.sub(.008).sub(blur), poolAt.add(.008).add(blur))
  const shown = wet.smoothstep(0, .25).mul(edge)

  const at = ground.mul(2.3), here = grain(at)
  const grit = vec2(grain(at.add(vec2(.006, 0))).sub(here), grain(at.add(vec2(0, .006))).sub(here)).mul(1.6).mul(water.oneMinus())
  const near = ground.fwidth().length().smoothstep(.006, .022).oneMinus()
  const rings = dropRing(ground.mul(5), clock).add(dropRing(ground.mul(6.7).add(17.3), clock))
  const tilt = grit.add(rings.mul(.2).mul(falling).mul(near).mul(water))
  const facing = vec3(tilt.x.negate(), 1, tilt.y.negate()).normalize()
  node.roughnessNode = mix(mix(.46, .3, soaked), .11, water)
  node.normalNode = cameraViewMatrix.mul(vec4(facing, 0)).xyz.normalize()

  // What the water reflects, thinned by the fog here: what lies under it has its own fog already.
  const fogOf = (scene: unknown) => (scene as { fog?: Fog | FogExp2 | null } | null)?.fog
  const seen = new Color(0, 0, 0)
  const fogColour = uniform(seen).onRenderUpdate(({ scene }) => { seen.copy(fogOf(scene)?.color ?? seen) })
  // Density of the exponential fog, or its start and end. A pair that is not in use stays 0.
  const thick = uniform(0).onRenderUpdate(({ scene }) => { const fog = fogOf(scene); return fog && 'density' in fog ? fog.density : 0 })
  const start = uniform(0).onRenderUpdate(({ scene }) => { const fog = fogOf(scene); return fog && 'near' in fog ? fog.near : 1e6 })
  const end = uniform(0).onRenderUpdate(({ scene }) => { const fog = fogOf(scene); return fog && 'far' in fog ? fog.far : 2e6 })
  const depth = positionView.z.negate()
  const haze = thick.mul(thick).mul(depth).mul(depth).negate().exp().oneMinus().max(depth.smoothstep(start, end))

  const toEye = cameraPosition.sub(positionWorld).normalize()
  const fresnel = facing.dot(toEye).clamp(0, 1).oneMinus().pow(5).mul(.98).add(.02)
  const shine = mix(mix(.12, .4, soaked), 1, water)
  const mirror = fresnel.min(.6).mul(shine)
  // A low ray meets walls, a steep one the sky. Their shapes show only as broken light and shade.
  const ray = toEye.negate().reflect(facing)
  const above = grain(ray.xz.div(ray.y.abs().add(.35)).mul(.21).add(ground.mul(.03)))
  const sky = fogColour.mul(mirror).mul(mix(.45, 1.3, ray.y.smoothstep(.02, .5))).mul(above.smoothstep(.38, .62).mul(1.1).add(.45))
  const glint = output.rgb.mul(shine).add(sky)
  const dark = mix(mix(.13, .34, soaked), .48, water)
  const clear = haze.oneMinus().mul(shown)
  node.fog = false
  node.outputNode = vec4(glint.min(.85).mul(clear), float(1).sub(dark.oneMinus().mul(mirror.mul(.6).oneMinus())).mul(clear))
  return node
}
