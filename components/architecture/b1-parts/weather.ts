// Wear laid over any finish by world position, so two floors sharing one Blender part are never marked alike.
// The GLSL given runs after the colour is known. It may read wearAt (metres), wearUp (the world normal) and the
// noise functions, change diffuseColor, and set wearRough or wearMetal (left below zero to keep the finish's own).
import * as T from 'three'
import { cloneFinish } from '../../../engine/lighting/surface-bake'

const noise = `
  float wHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float wNoise(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(mix(wHash(i), wHash(i + vec3(1,0,0)), f.x), mix(wHash(i + vec3(0,1,0)), wHash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(wHash(i + vec3(0,0,1)), wHash(i + vec3(1,0,1)), f.x), mix(wHash(i + vec3(0,1,1)), wHash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float wFbm(vec3 p) { return wNoise(p) * .55 + wNoise(p * 2.7) * .3 + wNoise(p * 7.1) * .15; }
`

const made = new Map<string, T.Material>()

export function weathered<M extends T.Material>(source: M, key: string, glsl: string): M {
  const id = source.uuid + key
  const known = made.get(id)
  if (known) return known as M
  const material = cloneFinish(source)
  const prepare = source.onBeforeCompile, program = source.customProgramCacheKey()
  material.customProgramCacheKey = () => program + '-weather-' + key
  material.onBeforeCompile = (shader, renderer) => {
    prepare.call(material, shader, renderer)
    shader.vertexShader = 'varying vec3 wearAt;\nvarying vec3 wearNormal;\n' + shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      wearAt = (modelMatrix * vec4(transformed, 1.)).xyz;
      wearNormal = mat3(modelMatrix) * objectNormal;`)
    shader.fragmentShader = 'varying vec3 wearAt;\nvarying vec3 wearNormal;\nfloat wearRough = -1.;\nfloat wearMetal = -1.;\n' + noise + shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec3 wearUp = normalize(wearNormal);
        ${glsl}
      }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      if (wearRough >= 0.) roughnessFactor = wearRough;`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      if (wearMetal >= 0.) metalnessFactor = wearMetal;`)
  }
  made.set(id, material)
  return material
}

/** Weathers every mesh under root whose material passes the test. */
export function weather(root: T.Object3D, key: string, glsl: string, test: (name: string) => boolean = () => true) {
  root.traverse(o => {
    if (!(o instanceof T.Mesh) || Array.isArray(o.material) || !o.material.visible || !test(o.material.name)) return
    o.material = weathered(o.material, key, glsl)
  })
}
