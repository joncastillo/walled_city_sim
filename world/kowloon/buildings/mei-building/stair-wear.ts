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

// The soffit: leaks spread unevenly from a few places, each dried to a brown tide line, with black mould in the
// angles by the walls and patches of paint gone yellow or dark.
const soffit = `
  float broad = wFbm(wearAt * 1.7);
  float leak = wFbm(wearAt * vec3(2.6, 2.6, 2.1) + 11.) + (wNoise(wearAt * 23.) - .5) * .06;
  float wet = smoothstep(.52, .6, leak);
  float tide = smoothstep(.5, .53, leak) * (1. - smoothstep(.535, .575, leak));
  float wall = 1. - smoothstep(.03, .3 + .2 * wNoise(wearAt * 6.), min(wearAt.z + 4.15, -2.15 - wearAt.z));
  float spot = step(.66, wNoise(wearAt * 55.) * .55 + wNoise(wearAt * 13.) * .45);
  diffuseColor.rgb *= mix(.72, 1.18, smoothstep(.3, .7, broad));
  diffuseColor.rgb *= mix(vec3(1.), vec3(.8, .67, .48), wet * .75);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.11, .06, .025), tide * .75);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.025, .03, .02), wall * (.45 + .5 * spot));
`

// Treads from a floor's level up: feet have rubbed a paler path up the middle of each flight and ground the arris of
// every nosing round to bare aggregate, while pale dust and black dirt pack into the backs and ends.
const treads = (low: number) => `
  float south = step(-3.15, wearAt.z);
  float along = mix(-2.75 - wearAt.x, wearAt.x + 4.85, south) / .2625;
  float h = (wearAt.y - mix(${low.toFixed(3)}, ${(low + 1.36).toFixed(3)}, south) - along * .17) / .17;
  float lane = abs(wearAt.z - mix(-3.67, -2.63, south)) + (wFbm(wearAt * 9.) - .5) * .16;
  float path = 1. - smoothstep(.08, .34, lane);
  float grit = wNoise(wearAt * 140.), patchy = wFbm(wearAt * 7. + 5.);
  float arris = smoothstep(.78, .93, h + (wFbm(wearAt * 31.) - .5) * .32) * (1. - smoothstep(1.12, 1.25, h));
  float rubbed = arris * smoothstep(.25, .7, path + patchy * .6);
  float flatTop = smoothstep(.7, .95, wearUp.y);
  diffuseColor.rgb *= 1.25;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.17, .15, .115) * (.7 + .6 * grit), path * flatTop * smoothstep(.2, .75, patchy) * .7);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.27, .24, .19) * (.6 + .8 * grit), rubbed * .85);
  float dust = smoothstep(.22, .42, lane) * flatTop * smoothstep(.4, .75, wFbm(wearAt * 17.));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .18, .14), dust * .55);
  diffuseColor.rgb *= 1. - .5 * step(.72, wNoise(wearAt * 38.) * .6 + patchy * .4) * (1. - path);
  wearRough = mix(.78, .42, max(rubbed, path * flatTop * .6));
`

// Per floor, the parts given wear.
const skins: Record<number, Record<string, string>> = { 2: { rail, soffit, treads: treads(5.6) } }

export function dressUpper(part: T.Object3D, name: string, n: number) {
  const skin = skins[n]?.[name]
  if (skin) weather(part, name, skin)
}
