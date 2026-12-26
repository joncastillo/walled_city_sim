import type { MeshStandardMaterial } from 'three'
import type { MeshStandardNodeMaterial, NodeMaterial } from 'three/webgpu'
import {
  Fn, float, materialEmissive, materialReference, mix, normalWorldGeometry, positionWorld,
  texture, varyingProperty, vec3, vec4, vertexColor, wgsl, wgslFn,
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

export function nativeMaterial(node: NodeMaterial, material: MeshStandardMaterial) {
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
