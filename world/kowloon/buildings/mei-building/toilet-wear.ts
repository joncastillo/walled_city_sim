// Each floor's own wear on the toilet parts, which all three floors load from the same files.
import * as T from 'three'
import { weather } from '../../../../components/architecture/b1-parts/weather'

type Skin = [materials: RegExp, glsl: string]

// Enamel knocked through to black iron: each chip is a shallow pit with a proud glassy lip and a rust bloom round it.
const enamelChips = `
  float field = wFbm(wearAt * 30.) + (wNoise(wearAt * 140.) - .5) * .09;
  float core = smoothstep(.7, .715, field);
  float lip = smoothstep(.665, .695, field) * (1. - core);
  float bloom = smoothstep(.6, .7, field) * (1. - core);
  diffuseColor.rgb *= mix(vec3(1.), vec3(.78, .56, .34), bloom * .7);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.025, .02, .018) + vec3(.09, .03, .006) * wFbm(wearAt * 90.), core);
  diffuseColor.rgb *= 1. + lip * .25;
  wearBump = .0016 * lip - .0022 * core + .0006 * wNoise(wearAt * 110.) * core;
  if (core > .5) { wearRough = .75; wearMetal = .25; }
`

// A red pail long in use: moulded hoops catching the light, pale stress and scuffs round the foot and lip, scratches,
// a chalky lime ring inside and out where water has stood, and grime in soft streaks.
const oldPlastic = (foot: number) => `
  float h = wearAt.y - ${foot.toFixed(3)};
  float scuff = smoothstep(.55, .75, wFbm(wearAt * vec3(16., 34., 16.))) * (1. - smoothstep(.02, .11, h) * (1. - smoothstep(.27, .31, h)));
  float scratch = smoothstep(.79, .86, wNoise(vec3(wearAt.x * 34. + wearAt.y * 90., wearAt.y * 260. - wearAt.x * 80., wearAt.z * 34.)));
  float lime = (1. - smoothstep(.004, .022, abs(h - .225 + (wFbm(wearAt * 30.) - .5) * .03))) * smoothstep(.25, .65, wFbm(wearAt * 55.));
  float grime = smoothstep(.45, .75, wFbm(wearAt * vec3(26., 6., 26.) + 2.)) * (1. - smoothstep(.04, .24, h));
  float fade = wFbm(wearAt * 7.);
  diffuseColor.rgb *= mix(vec3(.74, .7, .7), vec3(1.18, 1.1, 1.05), fade);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.5 + vec3(.09, .06, .05), max(scuff * .8, scratch * .7));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.5, .47, .4), lime * .55);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.07, .045, .025), grime * .7);
  wearBump = .0035 * (smoothstep(.006, .0, abs(h - .088)) + smoothstep(.006, .0, abs(h - .202))) - .0002 * scratch + .0004 * wFbm(wearAt * 45.);
  wearRough = clamp(.2 + .3 * fade + .45 * max(scuff, max(lime, grime)), 0., 1.);
`

// Per floor and part.
const skins: Record<number, Record<string, Skin[]>> = {
  2: {
    basin: [[/wc-(enamel|blue)/, enamelChips]],
    bucket: [[/wc-(plastic|scoop)/, oldPlastic(5.65)]],
  },
}

export function dressWash(group: T.Object3D, name: string, n: number) {
  for (const [materials, glsl] of skins[n]?.[name.replace(/\d$/, '')] ?? []) weather(group, name.replace(/\d$/, '') + n + materials.source, glsl, m => materials.test(m))
}
