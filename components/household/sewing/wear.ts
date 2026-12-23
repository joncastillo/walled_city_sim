// Age laid over the sewing workshop's parts by world position (weather.ts), so copies of a part do not match.
import type * as T from 'three'
import { weather } from '../../architecture/b1-parts/weather'

// Canvas that has hung for years: sun-bleached on top, water-stained with a tide ring, streaked and grey at the hem.
const canvas = `
  float fade = smoothstep(.3, .75, wFbm(wearAt * 2.6));
  float grey = dot(diffuseColor.rgb, vec3(.3, .55, .15));
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(grey), vec3(.55, .48, .34), .45), .2 + fade * .35);
  float spill = wFbm(wearAt * vec3(5.5, 9., 6.5) + 11.);
  diffuseColor.rgb *= mix(vec3(1.), vec3(.74, .62, .44), smoothstep(.55, .62, spill) * .75);
  diffuseColor.rgb *= mix(vec3(1.), vec3(.55, .42, .28), smoothstep(.04, 0., abs(spill - .565)) * .7);
  float run = smoothstep(.52, .75, wFbm(wearAt * vec3(34., 4., 34.)));
  diffuseColor.rgb *= mix(vec3(1.), vec3(.6, .53, .42), run * .7 * (1. - smoothstep(.4, .9, abs(wearUp.y))));
  diffuseColor.rgb *= 1. - .25 * smoothstep(.45, .7, wFbm(wearAt * 17.));
  wearRough = .96;
`

// Carton board that has been used over and over: soft brown patches, a damp skirt off the floor, hand grime, scuffs.
const board = `
  float blot = wFbm(wearAt * 7. + 3.);
  diffuseColor.rgb *= mix(vec3(1.), vec3(.66, .55, .4), smoothstep(.5, .66, blot) * .8);
  float tide = 8.41 + .07 * wFbm(wearAt * vec3(6., 0., 6.));
  diffuseColor.rgb *= mix(vec3(1.), vec3(.55, .44, .32), smoothstep(tide, tide - .03, wearAt.y));
  diffuseColor.rgb *= mix(vec3(1.), vec3(.45, .34, .22), smoothstep(.012, 0., abs(wearAt.y - tide)) * .6);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.5, .36, .2), smoothstep(.68, .74, wFbm(wearAt * vec3(30., 55., 30.))) * .55);
  diffuseColor.rgb *= 1. - .3 * smoothstep(.45, .75, wFbm(wearAt * 19. + 9.));
  wearRough = .95;
  wearBump = .0022 * wFbm(wearAt * 22.);
`

type Layer = [name: RegExp, key: string, glsl: string]
const layers: Record<string, Layer[]> = {
  'sw-awning': [[/sw-(awning|khaki|cotton-binding)/, 'canvas', canvas]],
  'sw-cartons': [[/sw-cardboard/, 'board', board]],
}

export function wearPart(root: T.Object3D, part: string) {
  for (const [name, key, glsl] of layers[part] ?? []) weather(root, key, glsl, m => name.test(m))
}
