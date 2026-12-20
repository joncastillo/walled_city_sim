import * as T from 'three'
import { noiseTile } from './surface-detail-noise'

// Mould, clumped dust and drips on everything that stands in the block, drawn in the shader from world position,
// so pipes, sills, ledges, grilles and wall feet all get them without new meshes or lights.
const code = `
varying vec3 kwPos;
uniform sampler2D kwTex;
float kwN3(vec3 p) { return textureLod(kwTex, (p.xy + p.z * vec2(37.3, 17.7) + .5) / 256., 0.).r; }
`
const paint = `
{
  vec3 face = normalize(cross(dFdx(kwPos), dFdy(kwPos)));
  float city = smoothstep(-.3, .3, kwPos.z), y = kwPos.y;
  float speck = kwN3(kwPos * 55.), fine = kwN3(kwPos * 17.);
  // Mould blooms in colonies with a speckled rim: thick at wall feet and under ledges, scattered higher.
  float colony = kwN3(kwPos * 1.9) * .65 + kwN3(kwPos * 5.3 + 11.) * .35;
  float damp = .2 * (1. - smoothstep(.1, 1.3, y)) + .12 * smoothstep(.4, .8, -face.y);
  float bloom = smoothstep(.66, .8, colony + damp + (fine - .5) * .22) * smoothstep(.2, .55, speck + colony - .5);
  vec3 mould = mix(vec3(.008, .01, .007), vec3(.024, .03, .019), smoothstep(.4, .65, kwN3(kwPos * 3.1 + 29.)));
  diffuseColor.rgb = mix(diffuseColor.rgb, mould, bloom * .6 * city * mix(1., .25, smoothstep(.6, .9, face.y) * step(y, .25)));
  // Grey dust and lint clumped on whatever faces up, above the floor the feet keep clear.
  float up = smoothstep(.45, .85, face.y) * smoothstep(.2, .4, y);
  float clump = smoothstep(.4, .68, kwN3(kwPos * 9.) * .6 + fine * .4);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.23, .215, .185) * (.6 + .8 * speck), up * (.25 + .7 * clump) * city);
  // Tufts snagged on the sides of bars, cables and rough render.
  float tuft = smoothstep(.79, .86, kwN3(kwPos * 13. + 71.) + (speck - .5) * .2) * smoothstep(1.2, 2.1, y);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.17, .16, .14), tuft * .4 * city);
}
`
// Wet film: patches and runs turn glossy.
const wet = `
roughnessFactor *= 1. - .6 * smoothstep(.55, .75, kwN3(vec3(kwPos.x * 4., kwPos.y * 1.3, kwPos.z * 4.) + 5.)) * step(kwPos.y, 3.5);
`

export function grot(root: T.Object3D) {
  const skip = new Set<T.Material>(), found = new Set<T.Material>()
  root.traverse(o => {
    if (!(o instanceof T.Mesh)) return
    for (const m of [o.material].flat()) (o instanceof T.SkinnedMesh ? skip : found).add(m)
  })
  for (const material of found) {
    const lit = material instanceof T.MeshStandardMaterial || material instanceof T.MeshLambertMaterial
    if (!lit || skip.has(material) || material.transparent || material.userData.grot) continue
    material.userData.grot = true
    const before = material.onBeforeCompile, key = material.customProgramCacheKey()
    material.onBeforeCompile = (shader, renderer) => {
      before.call(material, shader, renderer)
      if (shader.vertexShader.includes('kwPos')) return // a material copied from a patched one already carries it
      shader.uniforms.kwTex = { value: noiseTile }
      shader.vertexShader = 'varying vec3 kwPos;\n' + shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        vec4 kwW = vec4(transformed, 1.);
        #ifdef USE_BATCHING
          kwW = batchingMatrix * kwW;
        #endif
        #ifdef USE_INSTANCING
          kwW = instanceMatrix * kwW;
        #endif
        kwPos = (modelMatrix * kwW).xyz;`)
      shader.fragmentShader = code + shader.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>' + paint)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>' + wet)
    }
    material.customProgramCacheKey = () => 'kw-grot' + key
    material.needsUpdate = true
  }
}
