// Wear laid over any finish by world position, so two floors sharing one Blender part are never marked alike.
// The GLSL given runs after the colour is known. It may read wearAt (metres), wearUp (the world normal) and the
// noise functions, change diffuseColor, set wearRough or wearMetal (left below zero to keep the finish's own), set
// wearBump, a height in metres that tilts the light, scale what the finish gives off itself by wearGlow, and set
// wearShine, light from a nearby lamp that the surface throws back in its own colour.
import * as T from 'three'
import { cloneFinish } from '../../../../engine/lighting/surface-bake'

const noise = `
  // No sine: its error differs between two corners' sums on some cards, and the noise broke into facets.
  float wHash(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float wNoise(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(mix(wHash(i), wHash(i + vec3(1,0,0)), f.x), mix(wHash(i + vec3(0,1,0)), wHash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(wHash(i + vec3(0,0,1)), wHash(i + vec3(1,0,1)), f.x), mix(wHash(i + vec3(0,1,1)), wHash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  // Each octave is turned, so thresholds do not break along the noise's own grid.
  float wFbm(vec3 p) {
    const mat3 turn = mat3(0., .8, .6, -.8, .36, -.48, -.6, -.48, .64);
    // A finish may call this forty times, and the graphics driver copies it out in full for each call. As four
    // written-out octaves that took minutes to build a shader (2026-12-25). A loop is short, but only while the
    // driver cannot tell that it always runs four times, so the count hangs on a place that is never reached.
    vec4 grow = vec4(1., 2.3, 2.4, 2.2), part = vec4(.5, .27, .15, .08);
    int octaves = wearAt.x > 1e9 ? 1 : 4;
    float sum = 0.;
    for (int o = 0; o < octaves; o++) {
      p = turn * p * grow.x;
      sum += wNoise(p) * part.x;
      grow = grow.yzwx;
      part = part.yzwx;
    }
    return sum;
  }
`

const made = new Map<string, T.Material>()
// What each weathered finish was made from, so a second layer joins the first in one program.
const layers = new WeakMap<T.Material, { base: T.Material, key: string, glsl: string, uniforms: Record<string, T.Texture> }>()

/** The finish a weathered one was made from, or the finish itself if it has no wear. */
export const finishUnder = (material: T.Material) => layers.get(material)?.base ?? material

export function weathered<M extends T.Material>(source: M, key: string, glsl: string, uniforms: Record<string, T.Texture> = {}): M {
  const under = layers.get(source)
  if (under) return weathered(under.base as M, under.key + key, under.glsl + '{' + glsl + '}', { ...under.uniforms, ...uniforms })
  const id = source.uuid + key
  const known = made.get(id)
  if (known) return known as M
  const material = cloneFinish(source)
  const prepare = source.onBeforeCompile, program = source.customProgramCacheKey()
  material.customProgramCacheKey = () => program + '-weather-' + key
  material.onBeforeCompile = (shader, renderer) => {
    prepare.call(material, shader, renderer)
    for (const [name, value] of Object.entries(uniforms)) shader.uniforms[name] = { value }
    // A copy of an already weathered finish keeps its hook but not its record above. A second set of the same
    // declarations does not compile, so the first layer stands.
    if (shader.vertexShader.includes('varying vec3 wearAt;')) return
    shader.vertexShader = 'varying vec3 wearAt;\nvarying vec3 wearNormal;\n' + shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      wearAt = (modelMatrix * vec4(transformed, 1.)).xyz;
      wearNormal = mat3(modelMatrix) * objectNormal;`)
    shader.fragmentShader = 'varying vec3 wearAt;\nvarying vec3 wearNormal;\nfloat wearRough = -1.;\nfloat wearMetal = -1.;\nfloat wearBump = 0.;\nfloat wearGlow = 1.;\nvec3 wearShine = vec3(0.);\n' + Object.keys(uniforms).map(name => 'uniform sampler2D ' + name + ';\n').join('') + noise + shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec3 wearUp = normalize(wearNormal);
        {${glsl}}
      }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      if (wearRough >= 0.) roughnessFactor = wearRough;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance = totalEmissiveRadiance * wearGlow + wearShine * diffuseColor.rgb;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), rx = cross(sy, normal), ry = cross(normal, sx);
        float det = dot(sx, rx) * faceDirection;
        normal = normalize(abs(det) * normal - sign(det) * (dFdx(wearBump) * rx + dFdy(wearBump) * ry));
      }`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      if (wearMetal >= 0.) metalnessFactor = wearMetal;`)
  }
  made.set(id, material)
  layers.set(material, { base: source, key, glsl: '{' + glsl + '}', uniforms })
  return material
}

/** Weathers every mesh under root whose material passes the test. */
export function weather(root: T.Object3D, key: string, glsl: string, test: (name: string) => boolean = () => true, uniforms?: Record<string, T.Texture>) {
  root.traverse(o => {
    if (!(o instanceof T.Mesh) || Array.isArray(o.material) || !o.material.visible || !test(o.material.name)) return
    o.material = weathered(o.material, key, glsl, uniforms)
  })
}
