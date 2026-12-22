// A fine texture for every lit surface that has none of its own: mottled paint and plaster, streaked metal
// and, where a material defines CLOTH, a woven cloth (which also goes over a cloth's own picture).
// It is worked out from the object's own size in metres, so it needs no UVs and does not move with the object.
// Import once, before the first material is compiled.
import { ShaderChunk, type Material } from 'three'

// Marks a material as cloth, so that it gets the weave.
export function asCloth<M extends Material>(material: M) {
  const holder = material as M & { defines?: Record<string, unknown> }
  holder.defines = { ...holder.defines, CLOTH: '' }
  return material
}

const lit = 'defined(STANDARD) || defined(LAMBERT)'
const plain = 'defined(CLOTH) || (!defined(USE_MAP) && !defined(USE_NORMALMAP) && !defined(USE_BUMPMAP) && !defined(USE_ROUGHNESSMAP))'

ShaderChunk.common += `
#if ${lit}
varying vec3 vGrain;
float grainHash(vec3 p) { p = fract(p * .3183099 + vec3(.1, .17, .13)); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float grainNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(mix(grainHash(i), grainHash(i + vec3(1, 0, 0)), f.x), mix(grainHash(i + vec3(0, 1, 0)), grainHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(grainHash(i + vec3(0, 0, 1)), grainHash(i + vec3(1, 0, 1)), f.x), mix(grainHash(i + vec3(0, 1, 1)), grainHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
#endif
`

ShaderChunk.fog_vertex += `
#if ${lit}
{
  vec4 grainAt = vec4(transformed, 1.);
  #ifdef USE_INSTANCING
  grainAt = instanceMatrix * grainAt;
  #endif
  vGrain = grainAt.xyz * vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
}
#endif
`

// A pattern finer than a pixel fades out, so distant surfaces do not sparkle.
ShaderChunk.color_fragment += `
#if ${lit}
#if ${plain}
{
  vec3 wide = fwidth(vGrain);
  float pixel = max(wide.x, max(wide.y, wide.z));
  #ifdef CLOTH
  // Each thread wanders a little: a perfectly even weave reads as a grid of dots.
  vec3 thread = sin(vGrain * 850. + 3. * vec3(grainNoise(vGrain * 160.), grainNoise(vGrain * 160. + 9.), grainNoise(vGrain * 160. + 23.)));
  float weave = (thread.x * thread.y + thread.y * thread.z + thread.z * thread.x) * (1. - smoothstep(.0022, .0048, pixel));
  float slub = grainNoise(vGrain * 55.) - .5;
  diffuseColor.rgb *= 1. + .06 * weave + .18 * slub;
  #else
  float mottle = grainNoise(vGrain * 14.) - .5;
  float patches = grainNoise(vGrain * 55.) - .5;
  float fleck = (grainNoise(vGrain * 240.) - .5) * (1. - smoothstep(.0025, .007, pixel));
  diffuseColor.rgb *= 1. + .3 * mottle + .28 * patches + .34 * fleck;
  #endif
}
#endif
#endif
`

ShaderChunk.roughnessmap_fragment += `
#if ${lit}
#if ${plain}
{
  float wear = grainNoise(vGrain * vec3(14., 90., 14.)) - .5;
  roughnessFactor = clamp(roughnessFactor + .3 * wear, .05, 1.);
}
#endif
#endif
`
