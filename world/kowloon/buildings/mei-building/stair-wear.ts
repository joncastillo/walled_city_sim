// The wear that sets the 2/F and 3/F stair apart from the 1/F flight whose parts they share.
import * as T from 'three'
import { weather } from '../../../../components/architecture/b1-parts/weather'

// Red enamel rubbed through on the crown where hands slide: brown primer round dark polished steel, chips on the
// shoulders, and a dull film of hand grime that breaks up the gloss.
const rail = `
  float grab = wFbm(wearAt * vec3(5.5, 7., 5.5));
  float crown = smoothstep(.45, .9, wearUp.y);
  float fine = wNoise(wearAt * 190.);
  float rubbed = grab + (fine - .5) * .16 + crown * .1;
  float primer = smoothstep(.59, .605, rubbed) * smoothstep(.2, .6, wearUp.y);
  float bare = smoothstep(.65, .665, rubbed) * smoothstep(.2, .6, wearUp.y);
  float chip = step(.79, wNoise(wearAt * 75.) * .7 + wNoise(wearAt * 23.) * .3);
  float hand = smoothstep(.35, .7, wFbm(wearAt * 11. + 3.));
  diffuseColor.rgb *= mix(vec3(1.), vec3(.6, .52, .5), hand * .7);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.19, .07, .035), max(primer, chip));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.16, .14, .12) * (.7 + .6 * wNoise(wearAt * vec3(400., 60., 60.))), bare);
  wearRough = .14 + hand * .34 + chip * .4;
  if (bare > .5) { wearRough = .3; wearMetal = .85; }
  else if (primer > .5) wearRough = .6;
`

// Per floor, the parts given wear.
const skins: Record<number, Record<string, string>> = { 2: { rail } }

export function dressUpper(part: T.Object3D, name: string, n: number) {
  const skin = skins[n]?.[name]
  if (skin) weather(part, name, skin)
}
