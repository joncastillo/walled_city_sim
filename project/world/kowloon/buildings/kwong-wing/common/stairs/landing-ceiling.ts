import { wallFinish } from '../../../../../../materials/wall-finish'

// The 2/F slab is also the 1/F ceiling. Keep all six faces in the same
// lightmap box. On the underside, U runs east and V runs south.
// Infer a thin lime coat from the pale render noted in stair-render.ts.
const underside = `
  float soundCoat = 0.;
  if (landingDown > .5) {
    vec2 toRearSouth = vec2(panelUV.x, 1. - panelUV.y) * metres;
    float joint = min(toRearSouth.x, toRearSouth.y);
    float lip = (1. - panelUV.x) * metres.x;
    float tide = joint + .14 * (shelter - .5) + .05 * (age - .5) + .012 * (grit - .5);
    float bloom = (1. - smoothstep(.015, .32, tide)) * smoothstep(.31, .74, age + .23 * (shelter - .5));
    float loss = .53 * age + .29 * grit + .18 * shelter + .22 * bloom;
    loss += .24 * (1. - smoothstep(.002, .024, lip)) * gouge;
    float aa = max(.018, fwidth(loss) * .55);
    soundCoat = 1. - smoothstep(.72 - aa, .72 + aa, loss);
    float rim = 1. - smoothstep(aa, aa + .045, abs(loss - .72));
    vec3 lime = vec3(.56, .505, .419) * (.77 + .21 * age + .14 * grit + .12 * value);
    lime *= mix(vec3(1.), vec3(.66, .57, .46), bloom);
    lime *= 1. - .16 * (1. - smoothstep(.0, .037, joint)) * (.5 + grit);
    diffuseColor.rgb = mix(diffuseColor.rgb, lime, soundCoat) * (1. - .18 * rim);
  }`

export function landingCeiling() {
  // Match the kit concrete on the upper face, returns and exposed patches.
  const surface = wallFinish('cement', 33, '#8f8c84', .9)
  const prepare = surface.onBeforeCompile
  surface.customProgramCacheKey = () => 'kwong-wing-landing-ceiling'
  surface.onBeforeCompile = (shader, renderer) => {
    prepare(shader, renderer)
    const varying = 'varying float landingDown;\n'
    shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n landingDown = -normal.y;')
    shader.fragmentShader = varying + shader.fragmentShader
      .replace('#include <color_fragment>', underside + '\n#include <color_fragment>')
      .replace('#include <metalnessmap_fragment>', `
        roughnessFactor = mix(roughnessFactor, .93 + .06 * grit, soundCoat);
        #include <metalnessmap_fragment>`)
      .replace('#include <normal_fragment_maps>', `
        #include <normal_fragment_maps>
        normal = normalize(mix(normal, nonPerturbedNormal, .62 * soundCoat));`)
  }
  return surface
}
