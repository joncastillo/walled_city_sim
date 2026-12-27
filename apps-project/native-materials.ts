import type { MeshStandardMaterial } from 'three'
import { groundWear, wallWear } from './native-lane-wear'
import { nativeConcrete } from './native-concrete'
import type { MeshStandardNodeMaterial, NodeMaterial } from 'three/webgpu'
import {
  Fn, attribute, cameraProjectionMatrix, float, materialEmissive, materialOpacity, materialReference, mix,
  modelViewMatrix, normalWorldGeometry, positionLocal, positionWorld, texture, uniform, varying, varyingProperty,
  vec2, vec3, vec4, vertexColor, wgsl, wgslFn,
} from 'three/tsl'

const libraryHash = wgsl(`
fn libraryHash(p: vec3f) -> f32 {
  return fract(sin(dot(p, vec3f(127.1, 311.7, 74.7))) * 43758.5453);
}
`)

const libraryNoise = wgslFn(`
fn libraryNoise(p: vec3f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let s = f * f * (3.0 - 2.0 * f);
  let a = mix(libraryHash(i), libraryHash(i + vec3f(1,0,0)), s.x);
  let b = mix(libraryHash(i + vec3f(0,1,0)), libraryHash(i + vec3f(1,1,0)), s.x);
  let c = mix(libraryHash(i + vec3f(0,0,1)), libraryHash(i + vec3f(1,0,1)), s.x);
  let d = mix(libraryHash(i + vec3f(0,1,1)), libraryHash(i + vec3f(1,1,1)), s.x);
  return mix(mix(a, b, s.y), mix(c, d, s.y), s.z);
}
`, [libraryHash])

type LibraryWear = { scan: boolean, mean: number, wear: number, soil: number, dirt: number, chipped: boolean }

function steam(node: NodeMaterial) {
  const time = uniform(0).onRenderUpdate(() => performance.now() / 1000 % 3600)
  const puff = attribute('puff', 'vec3'), seed = puff.z
  const life = time.mul(.3).mul(seed.mul(7.3).fract().mul(.4).add(.8)).add(seed).fract()
  node.vertexNode = Fn(() => {
    const swayX = time.mul(.9).add(seed.mul(31)).add(life.mul(4)).sin().mul(.045)
    const swayZ = time.mul(.7).add(seed.mul(17)).add(life.mul(3)).cos().mul(.035)
    const x = swayX.add(seed.mul(13.1).fract().sub(.5).mul(.08))
    const y = seed.mul(3.7).fract().mul(.14).add(.24)
    const z = swayZ.add(seed.mul(9.7).fract().sub(.5).mul(.05))
    const view = modelViewMatrix.mul(vec4(positionLocal.add(vec3(x, y, z).mul(life)), 1))
    const roll = seed.mul(6.283).add(life.mul(seed.mul(5.1).fract().sub(.5)).mul(3))
    const rotated = vec2(roll.cos().mul(puff.x).sub(roll.sin().mul(puff.y)),
      roll.sin().mul(puff.x).add(roll.cos().mul(puff.y)))
    return cameraProjectionMatrix.mul(vec4(view.xy.add(rotated.mul(life.mul(.062).add(.022))), view.zw))
  })()
  const fade = life.smoothstep(0, .14).mul(float(1).sub(life.smoothstep(.3, 1)))
  node.opacityNode = materialOpacity.mul(varying(fade))
}

export function nativeMaterial(node: NodeMaterial, material: MeshStandardMaterial) {
  const key = material.customProgramCacheKey()
  if (key === 'stove-steam') steam(node)
  if ('roughnessNode' in node) {
    nativeConcrete(node as MeshStandardNodeMaterial, material)
    if (key.includes('lane-ground')) groundWear(node as MeshStandardNodeMaterial)
    if (key.includes('lane-walls')) wallWear(node as MeshStandardNodeMaterial)
  }
  if (material.userData.glowInColour && 'emissiveNode' in node) {
    const lit = node as MeshStandardNodeMaterial
    lit.emissiveNode = Fn(({ object }) => {
      const vertex = material.vertexColors ? vertexColor().rgb : vec3(1)
      const instance = 'instanceColor' in object && object.instanceColor ? varyingProperty('vec3', 'vInstanceColor') : vec3(1)
      return materialEmissive.mul(vertex).mul(instance)
    })()
  }
  const wear = material.userData.libraryWear as LibraryWear | undefined
  if (!wear) return
  // The finish's color map holds shade. The WebGL patch turns it into a
  // luminance multiplier before adding dirt and chips in world coordinates.
  const tint = materialReference('color', 'color')
  const at = positionWorld
  const noise = (scale: number, offset = 0) => libraryNoise({ p: at.mul(scale).add(offset) })
  let color = vec3(tint)
  if (material.map) {
    const texel = texture(material.map)
    const tone = wear.scan ? mix(1, texel.rgb.dot(vec3(.2126, .7152, .0722)).div(wear.mean), .75) : texel.r.mul(1.992)
    color = color.mul(tone.clamp(.45, 1.7))
  }
  const soil = noise(9).mul(.65).add(noise(31).mul(.35))
  color = color.mul(float(1).sub(soil.smoothstep(.46, .8).mul(wear.soil)))
  color = mix(color, color.mul(vec3(.82, .66, .46)), noise(5, 7).smoothstep(.55, .8).mul(wear.wear))
  const dirt = noise(70).mul(.7).add(soil.mul(.3)).smoothstep(.8, .84).mul(wear.dirt)
  color = mix(color, vec3(.2, .15, .1), dirt)
  if (wear.chipped) {
    const n = normalWorldGeometry.abs()
    const edge = float(1).sub(n.x.max(n.y.max(n.z)).smoothstep(.93, .995))
    const patch = noise(46).mul(.65).add(noise(130).mul(.35))
    const knocked = patch.smoothstep(.5, .54).mul(edge)
    const rim = patch.smoothstep(.44, .49).mul(.35).mul(edge).mul(float(1).sub(knocked))
    color = mix(color.mul(rim.add(1)), vec3(.16, .085, .04), knocked)
  }
  node.colorNode = vec4(color, 1)
}
