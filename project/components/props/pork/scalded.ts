// Scalded, scraped pig skin close up: follicle pores, grain, slack folds, blotched colour and patchy wet.
// Worked from the place of each point in the room, so it holds its true size on any carcass and needs no picture.
// For carcasses that stay still: the marks would slide over one that moved.
import type * as T from 'three'

const noise = `
varying vec3 skinAt;
float skinHash(vec3 p) {
  p = fract(mod(p, 289.) * .1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}
float skinNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(mix(skinHash(i), skinHash(i + vec3(1, 0, 0)), f.x), mix(skinHash(i + vec3(0, 1, 0)), skinHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(skinHash(i + vec3(0, 0, 1)), skinHash(i + vec3(1, 0, 1)), f.x), mix(skinHash(i + vec3(0, 1, 1)), skinHash(i + vec3(1)), f.x), f.y), f.z);
}
// At most one follicle to a 5 mm cell, kept clear of the cell's sides so no neighbour need be asked. The cells are
// bent first, or the follicles would stand in rows.
float skinPore(vec3 p) {
  p += (vec3(skinNoise(p * 75.), skinNoise(p * 75. + 31.), skinNoise(p * 75. + 59.)) - .5) * .012;
  vec3 cell = floor(p / .005), at = fract(p / .005);
  vec3 middle = .3 + .4 * vec3(skinHash(cell), skinHash(cell + 17.), skinHash(cell + 43.));
  return (1. - smoothstep(.08, .26, length(at - middle))) * step(.3, skinHash(cell + 71.));
}
`

const colour = `
  // Red cut flesh keeps its painted colour; only the pale skin and fat are worked.
  float skinPart = smoothstep(.09, .3, diffuseColor.g);
  // Marks smaller than a pixel fade out, or they would sparkle as the player walks.
  float skinNear = 1. - smoothstep(.0012, .004, length(fwidth(skinAt)));
  float pore = skinPore(skinAt) * skinNear;
  float blotch = skinNoise(skinAt * 17.), flush = skinNoise(skinAt * 41. + 7.), fleck = skinNoise(skinAt * 210.);
  // Undo the two atlas projections in pork.py. Both sides share the same
  // coordinates in metres, including where the texture turns around a leg.
  float side = abs(fract(vMapUv.x * 2.) - .5) * .5;
  float down = vMapUv.y * 1.4 - .06;
  float bend = down - side * .3 + (flush - .5) * .009;
  float hock = min(abs(bend - .147), abs(bend - .168));
  float knee = min(abs(bend - .952), abs(bend - .976));
  float joint = min(hock, knee);
  float limb = 1. - smoothstep(.015, .034, abs(side - (hock < knee ? .078 : .11)));
  float crease = limb * (1. - smoothstep(.0006, .005, joint));
  float neck = down + side * .42 + (blotch - .5) * .018;
  crease += (1. - smoothstep(.055, .085, side)) * (1. - smoothstep(.001, .009, abs(neck - 1.045)));
  crease *= 1. - smoothstep(.003, .012, length(fwidth(skinAt)));
  vec3 tone = mix(vec3(.98, .93, .82), vec3(.94, .93, .91), smoothstep(.3, .7, blotch));
  tone *= mix(vec3(1.), vec3(.97, .86, .84), smoothstep(.55, .9, flush));
  tone *= mix(vec3(1.), vec3(.84, .68, .61), crease);
  tone *= 1. - .1 * smoothstep(.65, .9, fleck) * skinNear;
  tone = mix(tone, vec3(.68, .5, .38), pore * .5);
  diffuseColor.rgb *= mix(vec3(1.), tone, skinPart);
`

const roughness = `
  // Wash water has run down in streaks and dried off elsewhere, leaving a waxy skin.
  float runoff = skinNoise(skinAt * vec3(115., 7., 115.) + (flush - .5) * .65);
  float wet = smoothstep(.66, .88, runoff) * (.45 + .55 * smoothstep(.32, 1.1, down));
  float dry = clamp(roughnessFactor + .13 + (blotch - .5) * .16 + pore * .16, .45, .83);
  roughnessFactor = mix(roughnessFactor, mix(dry, .32, wet), skinPart);
`

// Height in metres, turned into a lean of the surface by how it changes across the screen.
const relief = `
  float skinHeight = (skinNoise(skinAt * vec3(34., 95., 34.)) - .5) * .0011
    + skinNear * ((skinNoise(skinAt * 230.) - .5) * .00025 - pore * .00035);
  skinHeight = (skinHeight - crease * .00115) * skinPart;
  vec3 acrossX = dFdx(-vViewPosition), acrossY = dFdy(-vViewPosition);
  vec3 leanX = cross(acrossY, normal), leanY = cross(normal, acrossX);
  float spread = dot(acrossX, leanX);
  normal = normalize(abs(spread) * normal - sign(spread) * (dFdx(skinHeight) * leanX + dFdy(skinHeight) * leanY));
`

export function scalded<M extends T.Material>(material: M) {
  material.customProgramCacheKey = () => 'pork-scalded'
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 skinAt;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      skinAt = (modelMatrix * vec4(transformed, 1.)).xyz;`)
    shader.fragmentShader = noise + shader.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>' + colour)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>' + roughness)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + relief)
  }
  return material
}
