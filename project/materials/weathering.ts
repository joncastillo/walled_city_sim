import * as T from 'three'

// Grime, run stains, grit and wet patches worked into any lit material from world position, so parts built from
// flat colours and small canvas sheets stop reading as clean plastic. Safe on merged geometry and needs no UVs.
const noise = `
  float wHash(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float wNoise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(mix(wHash(i), wHash(i + vec3(1,0,0)), f.x), mix(wHash(i + vec3(0,1,0)), wHash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(wHash(i + vec3(0,0,1)), wHash(i + vec3(1,0,1)), f.x), mix(wHash(i + vec3(0,1,1)), wHash(i + vec3(1,1,1)), f.x), f.y), f.z); }
`

const made = new Map<string, T.Material>()

export function weather(root: T.Object3D, { grime = 1, wet = .5, keep }: { grime?: number, wet?: number, keep?: T.Material } = {}) {
  root.traverse(part => {
    const mesh = part as T.Mesh, m = mesh.material as T.MeshStandardMaterial
    if (!mesh.isMesh || Array.isArray(m) || m === keep || !(m.isMeshStandardMaterial || (m as unknown as T.MeshLambertMaterial).isMeshLambertMaterial) || m.userData.weathered) return
    const key = m.uuid + ':' + grime + ':' + wet
    let worn = made.get(key) as T.MeshStandardMaterial | undefined
    if (!worn) {
      worn = m.clone()
      worn.userData = { ...m.userData, weathered: true }
      const before = m.onBeforeCompile
      worn.onBeforeCompile = (shader, renderer) => {
        before.call(worn, shader, renderer)
        shader.uniforms.wGrime = { value: grime }
        shader.uniforms.wWet = { value: wet }
        shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wAt;')
          .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wPos = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nwPos = instanceMatrix * wPos;\n#endif\nwAt = (modelMatrix * wPos).xyz;')
        shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 wAt;\nuniform float wGrime, wWet;\n' + noise)
          .replace('#include <map_fragment>', `#include <map_fragment>
            float wBroad = wNoise(wAt * 4.) * .6 + wNoise(wAt * 13.) * .4;
            float wRun = wNoise(vec3(wAt.x * 38., wAt.y * 2.3, wAt.z * 38.));
            float wPit = smoothstep(.68, .82, wNoise(wAt * 75.));
            float wGrain = wNoise(wAt * 260.) - .5;
            float wFoot = 1. - smoothstep(.05, .75, wAt.y);
            float wDirt = smoothstep(.38, .72, wBroad) * .55 + smoothstep(.55, .85, wRun) * .4 + wPit * .32 + wFoot * .35;
            float wTone = clamp(1. - wDirt * wGrime * .75 + wGrain * .55 * wGrime, .12, 1.3);
            diffuseColor.rgb *= wTone * mix(vec3(1.), vec3(1.04, .97, .88), smoothstep(.45, .8, wNoise(wAt * 7. + 9.)) * wGrime);`)
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= wTone;')
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .12, wWet * smoothstep(.55, .75, wNoise(vec3(wAt.x * 9., wAt.y * 3.5, wAt.z * 9.))));')
      }
      worn.customProgramCacheKey = () => 'weathered' + (m.customProgramCacheKey?.() ?? '')
      made.set(key, worn)
    }
    mesh.material = worn
  })
}
