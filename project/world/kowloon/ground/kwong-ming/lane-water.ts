import type * as T from 'three'
import { liveUniform } from '../../../../../engine/ready-made/live-uniforms'
import { patina } from '../../../../materials/patina'

// How bright the sky in the water is: 1 by day. daylight() turns it down at night.
export const roadSky = liveUniform('road-sky', 1)

// The water lying on the lane between the cover and the gutter (P22). It is worked out from the place on the road,
// not from any mesh, so the paving and the glaze laid on it are wet alike and no sheet's outline can be traced
// in it. A broad film, drawn out along the lane, is broken by grit standing out of it, with damp concrete round
// it. It thins out toward the wall feet and both ways along the lane.
const film = `
  float standing = 0.;
  float laneFilm = 0.;
  {
    vec2 p = wetPoint.xz;
    float broad = texture2D(wetNoise, p * vec2(.47, .21) + vec2(.13, .41)).r - .5;
    float grit = texture2D(wetNoise, p * 1.3 + .37).r - .5;
    float fine = texture2D(wetNoise, p * 4.9 + .71).r - .5;
    float reach = (1. - smoothstep(.45, 1.3, abs(p.x) + grit * 1.1 + fine * .5))
      * smoothstep(-6.9, -4.6, p.y + broad * 3. + grit) * (1. - smoothstep(-1.3, 1.1, p.y + broad * 2. + grit * 2.));
    float speck = texture2D(wetNoise, p * 13. + .19).r - .5;
    // How high the concrete stands against the water. The trodden middle is worn lower, so it holds more.
    float high = broad * .8 + grit * .6 + fine * .7 + speck * .4 - mix(-.07, .09, 1. - smoothstep(.15, .75, abs(p.x - .12)));
    laneFilm = max((1. - smoothstep(-.05, .11, high)) * reach, standing);
    float soak = max((1. - smoothstep(0., .32, high)) * reach, laneFilm);
    diffuseColor.rgb *= 1. - .2 * soak - .22 * laneFilm;
    roughnessFactor = mix(roughnessFactor, .28, soak * .75);
    roughnessFactor = mix(roughnessFactor, .07, laneFilm);
  }
`

// Adds the water to a finish. It goes in ahead of whatever the finish already does after its roughness, so the
// lane's silt and dust still lie dull on top. `sky` is what the water throws back.
export function wetRoad(material: T.MeshStandardMaterial, sky: T.Texture) {
  const prepare = material.onBeforeCompile, key = material.customProgramCacheKey()
  // For the Unreal export: the water there is a level sheet of its own (lane-pools.ts), so the concrete is left dull.
  material.userData.chunkDull = true
  material.customProgramCacheKey = () => key + '-wet-road'
  material.onBeforeCompile = (shader, renderer) => {
    prepare.call(material, shader, renderer)
    shader.uniforms.wetNoise = { value: patina }
    shader.uniforms.slotMap = { value: sky }
    shader.uniforms.roadSky = roadSky
    shader.vertexShader = 'varying vec3 wetPoint;\n' + shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      wetPoint = (modelMatrix * vec4(transformed, 1.)).xyz;`)
    shader.fragmentShader = 'varying vec3 wetPoint; uniform sampler2D wetNoise, slotMap; uniform float roadSky;\n' + shader.fragmentShader
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>' + film)
      // A film follows the grit; a pool lies level over it.
      .replace('#include <emissivemap_fragment>', `normal = normalize(mix(normal, nonPerturbedNormal, laneFilm * .7));
        normal = normalize(mix(normal, normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz), laneFilm * laneFilm * .9));
        #include <emissivemap_fragment>`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
          vec3 thrown = normalize((vec4(reflect(-geometryViewDir, geometryNormal), 0.) * viewMatrix).xyz);
          // The open sky between the roofs is far brighter than the walls it passes between.
          radiance = mix(radiance, texture2D(slotMap, equirectUv(thrown)).rgb * vec3(2.1, 2.05, 1.95) * roadSky, laneFilm);
        #endif`)
  }
}
