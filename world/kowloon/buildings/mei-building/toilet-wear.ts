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

// Per floor and part.
const skins: Record<number, Record<string, Skin[]>> = {
  2: {
    basin: [[/wc-(enamel|blue)/, enamelChips]],
  },
}

export function dressWash(group: T.Object3D, name: string, n: number) {
  for (const [materials, glsl] of skins[n]?.[name.replace(/\d$/, '')] ?? []) weather(group, name.replace(/\d$/, '') + n + materials.source, glsl, m => materials.test(m))
}
