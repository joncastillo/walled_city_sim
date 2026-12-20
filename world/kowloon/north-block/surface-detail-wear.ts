import * as T from 'three'
import { tier } from '../../../engine/quality'
import { noiseTile } from './surface-detail-noise'
import { storeyRise } from './elevation'

// Decades of neglect on the block's walls, drawn in the shader from world position, so no two buildings repeat.
// For the Walled City only. Wraps a wall finish (materials/wall-finish.ts), which supplies wallPosition.
const noise = `
uniform sampler2D kwSoil;
float kwHash(vec2 p) { return textureLod(kwSoil, (floor(p) + .5) / 256., 0.).g; }
float kwNoise(vec2 p) { return textureLod(kwSoil, (p + .5) / 256., 0.).r; }
float kwFbm(vec2 p) { return .5 * kwNoise(p) + .25 * kwNoise(p * 2.13 + 7.) + .15 * kwNoise(p * 4.7 + 3.) + .1 * kwNoise(p * 11.3); }
`

const wear = `
{
  vec3 face = normalize(cross(dFdx(wallPosition), dFdy(wallPosition)));
  if (abs(face.y) < .5) {
    // Along the wall in metres, shifted by the face's direction so two faces of a corner differ.
    float u = abs(face.x) > abs(face.z) ? wallPosition.z + 17. * step(0., face.x) : wallPosition.x + 41. * step(0., face.z);
    float y = max(0., wallPosition.y);
    vec2 p = vec2(u, y);
    // Each stretch of about a flat's width has its own history.
    vec2 flat_ = vec2(floor((u + kwNoise(p * .7) * .8) / 3.1), floor((y + kwNoise(p * .9 + 5.) * .5) / ${storeyRise.toFixed(2)}));
    float a = kwHash(flat_), b = kwHash(flat_ + 19.), c = kwHash(flat_ + 47.);
    vec3 col = diffuseColor.rgb;
    float grain = kwNoise(p * 38.);
    // Repairs: a flat repainted or replastered in its own shade.
    col *= mix(vec3(.88), vec3(1.08, 1.05, 1.), a);
    // Small places where the plaster has fallen: a shallow hole down to grey render, shadowed under its upper edge.
    float peel = kwFbm(p * 3.4 + b * 9.) + .03 * grain;
    float edge = .775 - .035 * c + .04 * smoothstep(3., 7., y);
    float gone = smoothstep(edge, edge + .02, peel);
    float lip = gone - smoothstep(edge, edge + .02, kwFbm((p + vec2(0., .035)) * 3.4 + b * 9.) + .03 * grain);
    vec3 under = col * (.62 + .2 * grain);
    if (b > .75 && y < 3.) {
      vec2 q = vec2(u / .23 + .5 * mod(floor(y / .075), 2.), y / .075);
      float brick = step(.07, fract(q.x)) * step(.18, fract(q.y));
      under = mix(under, vec3(.15, .07, .045) * (.8 + .4 * kwHash(floor(q))), brick * gone);
    }
    col = mix(col, under, gone) * (1. - .35 * max(0., lip));
    // Damp run down from some sills only: broad, soft and faded.
    float below = fract((${storeyRise.toFixed(2)} * 4. + .65 - y) / ${storeyRise.toFixed(2)});
    float runs = smoothstep(.45, .8, kwNoise(vec2(u * 2.2, y * .5)) * .65 + .35 * kwFbm(p * 2.));
    col *= 1. - .22 * runs * (1. - smoothstep(.1, .8, below)) * step(.45, c);
    // An odd patch of rust bleeding from a bracket.
    float lane = floor(u / 1.3);
    float across = abs(u - (lane + .5) * 1.3 + .12 * (kwNoise(p * 6.) - .5));
    float drop = fract(y / ${storeyRise.toFixed(2)} + kwHash(vec2(lane, 3.)));
    float rust = step(.88, kwHash(vec2(lane, flat_.y))) * (1. - smoothstep(.01, .11, across)) * smoothstep(.5, .85, drop) * (1. - smoothstep(.85, .9, drop));
    col = mix(col, vec3(.17, .08, .035), rust * (.25 + .35 * kwFbm(p * 9.)));
    // Salt bloom, soot, then black mould rising from the lane.
    col = mix(col, vec3(.4, .39, .35), .16 * smoothstep(.66, .86, kwFbm(p * 2.4 + 31.)) * (1. - smoothstep(.5, 2.4, y)));
    col *= 1. - .45 * smoothstep(.55, .85, kwFbm(p * vec2(.6, .35) + 63.));
    float rise = .35 + 1.1 * kwFbm(vec2(u * 1.4, 2.));
    float mould = (1. - smoothstep(rise * .35, rise, y)) * smoothstep(.3, .65, kwFbm(p * 4.) + .25 * (1. - y / rise));
    col = mix(col, vec3(.028, .031, .022), mould * .65);
    diffuseColor.rgb = col;
  }
}
`

export function neglected<M extends T.Material>(material: M) {
  if (tier === 'low') return material
  const before = material.onBeforeCompile, key = material.customProgramCacheKey()
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer)
    shader.uniforms.kwSoil = { value: noiseTile }
    shader.fragmentShader = noise + shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>' + wear)
  }
  material.customProgramCacheKey = () => 'kw-neglected' + key
  return material
}
