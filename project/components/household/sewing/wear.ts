// Age laid over the sewing workshop's parts by world position (weather.ts), so copies of a part do not match.
import type * as T from 'three'
import { weather } from '../../architecture/b1-parts/weather'
import { paint, type Painting } from '../../architecture/b1-parts/paint-skin'

// Canvas that has hung for years: sun-bleached on top, water-stained with a tide ring, streaked and grey at the hem.
const canvas = `
  float fade = smoothstep(.3, .75, wFbm(wearAt * 2.6));
  float grey = dot(diffuseColor.rgb, vec3(.3, .55, .15));
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(grey), vec3(.55, .48, .34), .45), .2 + fade * .35);
  float spill = wFbm(wearAt * vec3(5.5, 9., 6.5) + 11.);
  diffuseColor.rgb *= mix(vec3(1.), vec3(.74, .62, .44), smoothstep(.55, .62, spill) * .75);
  diffuseColor.rgb *= mix(vec3(1.), vec3(.55, .42, .28), (1. - smoothstep(0., .04, abs(spill - .565))) * .7);
  float run = smoothstep(.52, .75, wFbm(wearAt * vec3(34., 4., 34.)));
  diffuseColor.rgb *= mix(vec3(1.), vec3(.6, .53, .42), run * .7 * (1. - smoothstep(.4, .9, abs(wearUp.y))));
  diffuseColor.rgb *= 1. - .25 * smoothstep(.45, .7, wFbm(wearAt * 17.));
  wearRough = .9 + .08 * run;
  wearBump = .00035 * wNoise(wearAt * 240.) - .00018 * run;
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

// Fan paint yellowed by years of smoke, clouded with cooking grease and dust, rusting through in freckles.
const fanPaint = `
  diffuseColor.rgb *= mix(vec3(1.), vec3(.82, .7, .46), .3 + .5 * smoothstep(.35, .7, wFbm(wearAt * 5.)));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.09, .065, .04), smoothstep(.46, .72, wFbm(wearAt * vec3(17., 34., 17.) + 5.)) * .7);
  float rust = smoothstep(.68, .72, wFbm(wearAt * 40. + 2.));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.14, .055, .02), rust);
  wearRough = .5 + .4 * wFbm(wearAt * 14.);
`

// Old shellac: worn through to pale wood on the edges people catch, darkened and tacky lower down, fly-specked.
const shellac = `
  float worn = smoothstep(.6, .7, wFbm(wearAt * vec3(11., 26., 11.) + 7.));
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 2.1 + vec3(.025, .012, .003), worn * .65);
  diffuseColor.rgb *= 1. - .45 * smoothstep(.45, .7, wFbm(wearAt * 7. + 19.));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.28, .24, .18), smoothstep(.72, .76, wFbm(wearAt * 61.)) * .5);
  wearRough = mix(.38, .85, max(worn, smoothstep(.4, .65, wFbm(wearAt * 13.))));
  wearBump = .0005 * wNoise(wearAt * vec3(30., 400., 30.));
`

// Old gloss on a much-handled frame: crazed and chipped to an ochre undercoat and grey timber, dust on the ledges.
const gloss = `
  float field = wFbm(wearAt * vec3(19., 13., 19.) + 23.);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33, .25, .11), smoothstep(.62, .63, field));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.09, .065, .045), smoothstep(.665, .675, field));
  diffuseColor.rgb *= 1. - .4 * smoothstep(.45, .72, wFbm(wearAt * 8. + 2.));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.19, .17, .13), step(.7, wearUp.y) * .55);
  wearBump = -.0007 * smoothstep(.62, .63, field);
  wearRough = mix(.4, .9, max(step(.63, field), step(.7, wearUp.y)));
`

// Black japan rubbed through to brown primer and bare iron where cloth and hands pass, filmed with oil and lint.
const japan = `
  float field = wFbm(wearAt * vec3(34., 48., 34.) + 3.);
  float flat_ = smoothstep(.5, .9, wearUp.y);
  float brown = smoothstep(.645, .7, field + .02 * flat_);
  float bare = smoothstep(.715, .735, field + .02 * flat_);
  diffuseColor.rgb = mix(diffuseColor.rgb + .006, vec3(.085, .042, .02), brown * .85);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.19, .17, .14), bare);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.14, .12, .09), smoothstep(.58, .8, wFbm(wearAt * 11.)) * flat_ * .2);
  wearRough = mix(.14, .5, smoothstep(.48, .72, wFbm(wearAt * 23.)));
  wearMetal = mix(.3, .8, bare);
  wearBump = .00025 * wFbm(wearAt * 160.) - .00012 * brown;
`

// Jute that has been dragged about a wet floor: black at the foot, greasy where hands haul it, old printed marks.
const jute = `
  float h = wearAt.y - 8.32;
  diffuseColor.rgb *= mix(vec3(1.), vec3(.9, .82, .68), wFbm(wearAt * 5.));
  float foot = 1. - smoothstep(.02, .2, h + (wFbm(wearAt * 13.) - .5) * .2);
  diffuseColor.rgb *= mix(vec3(1.), vec3(.3, .24, .17), foot * .9);
  float grease = smoothstep(.54, .68, wFbm(wearAt * 8. + 31.));
  diffuseColor.rgb *= mix(vec3(1.), vec3(.48, .38, .26), grease * .8);
  float tide = .26 + .06 * wFbm(wearAt * vec3(9., 0., 9.));
  diffuseColor.rgb *= 1. - .4 * smoothstep(.012, 0., abs(h - tide));
  diffuseColor.rgb *= 1. - .35 * smoothstep(.5, .7, wFbm(wearAt * 37.));
  wearRough = .98;
`

// A cushion sat on all day: flattened shine and a brown bloom in the middle, grime creeping in from the corners.
const sat = `
  float mid = wFbm(wearAt * 17. + 41.);
  diffuseColor.rgb *= mix(vec3(1.), vec3(.66, .55, .4), smoothstep(.42, .68, mid) * .75);
  diffuseColor.rgb *= 1. - .22 * smoothstep(.5, .72, wFbm(wearAt * 46.));
  wearRough = .9;
`

// The clock's cover glass: the painted-on streaks broken and faded to a soft sheen, dust settled inside the lower rim,
// a yellow film of smoke, and no hard points of lamp light.
const glint = `
  diffuseColor.a *= .22 + .3 * smoothstep(.4, .75, wFbm(wearAt * 38.));
  wearRough = .55;
`
const dome = `
  float low = smoothstep(10.47, 10.33, wearAt.y + (wFbm(wearAt * 29.) - .5) * .09);
  float speck = step(.74, wNoise(wearAt * 520.));
  diffuseColor.rgb = mix(vec3(.36, .28, .15), vec3(.14, .11, .06), speck);
  diffuseColor.a = .025 + .07 * smoothstep(.45, .75, wFbm(wearAt * 17.)) + low * (.16 + .3 * speck);
  wearRough = .34 + .4 * low;
`
const clockCase = `
  float chip = smoothstep(.67, .685, wFbm(wearAt * 61.));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.14, .1, .06), chip);
  float dust = smoothstep(.3, .9, wearUp.y);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.22, .19, .15), dust * .75);
  diffuseColor.rgb *= 1. - .35 * smoothstep(.45, .72, wFbm(wearAt * 23. + 5.));
  wearRough = mix(.34, .85, max(dust, chip));
  wearBump = -.0006 * chip;
`

type Layer = [name: RegExp, key: string, glsl: string]
const layers: Record<string, Layer[]> = {
  'sw-awning': [[/sw-(awning|khaki|cotton-binding)/, 'canvas', canvas]],
  'sw-ceilfan': [[/sw-paint-(fan|blade)/, 'fan', fanPaint]],
  'sw-drawers': [[/sw-wood-/, 'shellac', shellac]],
  'sw-stool': [[/sw-wood-/, 'shellac', shellac], [/sw-check/, 'sat', sat]],
  'sw-sewbench': [[/sw-wood-/, 'shellac', shellac]],
  'sw-sacks': [[/sw-burlap/, 'jute', jute]],
  'sw-machine': [[/sw-black-japan/, 'japan', japan], [/sw-wood-/, 'shellac', shellac]],
  'sw-hatchwin': [[/sw-paint-(frame|reveal)/, 'gloss', gloss], [/sw-wood-/, 'shellac', shellac]],
  // Only the workshop's copy of the brothel's clock: the brothel builds its own without this.
  'br-clock': [[/br-clockshine/, 'glint', glint], [/br-clockglass/, 'dome', dome], [/br-clockcase/, 'clockcase', clockCase]],
  'sw-cupboard': [[/sw-wood-/, 'shellac', shellac]],
  'sw-cartons': [[/sw-cardboard/, 'board', board]],
}

// Painted pictures laid over the same parts.
const pictures: Record<string, [RegExp, Painting]> = {
  'sw-cupboard': [/sw-wood-/, { picture: 'veneer', span: .6, mix: .7 }],
  'sw-drawers': [/sw-wood-/, { picture: 'veneer', span: .55, mix: .75 }],
  'sw-sewbench': [/sw-wood-/, { picture: 'benchtop', span: .8, mix: .85 }],
  'sw-dresses': [/^sw-(floral|rose)/, { picture: 'dresssilk', span: .42, mix: .85, mode: 'colour', then: 'diffuseColor.rgb *= .8;' }],
}

export function wearPart(root: T.Object3D, part: string) {
  for (const [name, key, glsl] of layers[part] ?? []) weather(root, key, glsl, m => name.test(m))
  if (!pictures[part]) return
  const [name, painting] = pictures[part]
  paint(root, painting, m => name.test(m))
}
