// Each floor's own wear on the toilet parts, which all three floors load from the same files.
import * as T from 'three'
import { weather } from '../../../../components/architecture/b1-parts/weather'
import { paint, type Painting } from '../../../../components/architecture/b1-parts/paint-skin'
import { floorY } from './plan'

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

// No two pails have had the same years: one floor's or toilet's is bleached by sun on a roof line, another's gone
// dull and dark. The hue stays red, as the water in them mirrors a red wall.
const sunned = (floor: number) => `
  float pick = fract(${(floor * .37).toFixed(3)} + .43 * step(-5., wearAt.x));
  float bleach = smoothstep(.45, .95, pick);
  float grey = dot(diffuseColor.rgb, vec3(.35, .5, .15));
  diffuseColor.rgb = mix(diffuseColor.rgb, grey * vec3(2., 1.25, 1.1), bleach * .45);
  diffuseColor.rgb *= mix(.7, 1., smoothstep(.1, .4, pick));
`

/** The same ageing for a pail that is built in code, standing on `floor`. */
export const agedPail = (pail: T.Object3D, floor: number) => weather(pail, 'pail' + floor.toFixed(2), oldPlastic(floor), name => name === 'pail-plastic')

// The closet ceiling: old limewash gone patchy, blistered and sagging, black mould thick in the corners and along
// the angle with each wall, and a damp ring round a leak from the floor above.
const ceilingMould = `
  float room = step(-5., wearAt.x);
  float edgeX = min(wearAt.x - mix(-6.2, -4.9, room), mix(-5.1, -3.8, room) - wearAt.x);
  float edgeZ = min(wearAt.z - 1.85, 3.05 - wearAt.z);
  float near = min(edgeX, edgeZ);
  float corner = length(vec2(edgeX, edgeZ));
  float broad = wFbm(wearAt * 3.3);
  float lime = smoothstep(.5, .54, wFbm(wearAt * 5.5 + 21.) + (wNoise(wearAt * 46.) - .5) * .07);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33, .29, .2) * (.7 + .6 * broad), lime * .75);
  float colony = wFbm(wearAt * 9. + 5.) * .55 + wFbm(wearAt * 38.) * .45;
  float reach = max(1. - smoothstep(.0, .14 + .12 * broad, near), 1. - smoothstep(.04, .42, corner));
  float mould = smoothstep(.62 - reach * .3, .7 - reach * .26, colony) * reach;
  float speck = step(.72, wNoise(wearAt * 85.)) * smoothstep(.1, .8, reach);
  diffuseColor.rgb *= 1. - .45 * reach * reach;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .016, .01), max(mould * .93, speck * .7));
  vec2 leak = wearAt.xz - vec2(mix(-5.92, -4.05, room), 2.75);
  float ring = length(leak) + (wFbm(wearAt * 8.) - .5) * .2;
  diffuseColor.rgb *= mix(vec3(1.), vec3(.66, .5, .32), 1. - smoothstep(.19, .21, ring));
  diffuseColor.rgb *= 1. - .5 * smoothstep(.17, .195, ring) * (1. - smoothstep(.2, .215, ring));
  wearBump = .006 * broad + .004 * lime * wFbm(wearAt * 17.) + .0015 * mould * wNoise(wearAt * 90.) + .002 * wFbm(wearAt * 30.);
`

// The high cistern weeps: chalky scale crusts each joint of the flush pipe and runs down below it, rust bleeds at
// the joints, and the tank's foot and lid seam carry brown drip lines.
const limescale = (floor: number) => `
  float h = wearAt.y - ${floor.toFixed(3)};
  float run = wFbm(wearAt * vec3(75., 9., 75.));
  float crust = 0.;
  crust = max(crust, smoothstep(.34, .5, h) * (1. - smoothstep(.6, .66, h)) * smoothstep(.42, .62, run + (h - .5) * 1.1));
  crust = max(crust, smoothstep(.98, 1.14, h) * (1. - smoothstep(1.23, 1.29, h)) * smoothstep(.4, .6, run));
  float rust = smoothstep(.5, .7, wFbm(wearAt * 40. + 3.)) * max(1. - smoothstep(.015, .05, abs(h - .62)), 1. - smoothstep(.02, .06, abs(h - 1.245)));
  float tank = step(1.26, h);
  float drip = tank * smoothstep(.56, .68, run) * max(1. - smoothstep(1.28, 1.4, h), smoothstep(1.47, 1.575, h) * (1. - smoothstep(1.58, 1.6, h)));
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.62, .43, .22), drip * .85);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.6, .57, .46) * (.75 + .5 * wNoise(wearAt * 130.)), crust);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.19, .075, .022), rust * .85);
  wearBump = .0018 * crust * wFbm(wearAt * 110.) + .0008 * rust * wNoise(wearAt * 160.);
  if (crust + rust > .4) wearRough = .92;
`

// The boarded door: paint flaked in patches to an old green coat and bare timber, black hand grime round the pull
// and the free edge, shoe scuffs and splashes rising from the wet floor.
const handledDoor = (floor: number) => `
  float h = wearAt.y - ${floor.toFixed(3)};
  float grain = wNoise(wearAt * vec3(220., 7., 220.));
  float field = wFbm(wearAt * vec3(11., 7., 11.)) + (wFbm(wearAt * 34.) - .5) * .12 + (grain - .5) * .02 + .1 * (1. - smoothstep(.1, .55, h));
  float green = smoothstep(.635, .65, field);
  float wood = smoothstep(.69, .705, field);
  float pull = length(vec2((wearAt.z - 2.45) * 1.5, h - 1.02)) + (wFbm(wearAt * 19.) - .5) * .2;
  float hand = (1. - smoothstep(.05, .3, pull)) * smoothstep(.2, .7, wFbm(wearAt * 31.));
  float splash = 1. - smoothstep(.1, .5, h + (wFbm(wearAt * 13.) - .5) * .35);
  float kick = smoothstep(.63, .7, wFbm(wearAt * vec3(30., 75., 12.) + 7.)) * (1. - smoothstep(.2, .45, h));
  diffuseColor.rgb *= mix(vec3(1.), vec3(.6, .55, .42), smoothstep(.4, .75, wFbm(wearAt * vec3(16., 2.5, 16.))) * .75);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.14, .2, .16) * (.8 + .4 * grain), green);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.16, .085, .04) * (.55 + .9 * grain), wood);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.05, .038, .022), max(hand * .8, max(splash * .65, kick * .9)));
  wearBump = -.0009 * green - .0009 * wood + .0005 * grain * wood + .0003 * wFbm(wearAt * vec3(90., 14., 90.));
  wearRough = mix(.5, .9, max(wood, splash));
  if (hand > .4) wearRough = .25;
`

// The drain: the screed darkened and wet where water runs to it, with rust and scum round the iron, fading to
// nothing before the edge of the patch so it has no outline.
const wetDrain = `
  float r = length(wearAt.xz - vec2(wearAt.x < -5. ? -5.27 : -3.97, 2.55)) + (wFbm(wearAt * 38.) - .5) * .04;
  float wet = 1. - smoothstep(.065, .112, r);
  float scum = smoothstep(.055, .072, r) * (1. - smoothstep(.078, .098, r)) * smoothstep(.35, .65, wFbm(wearAt * 75.));
  // Only a touch darker: the screed under it is already wet, and darkened twice the collar read as a black hole.
  diffuseColor.rgb *= 1. + .2 * wet;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12, .052, .016), scum * .8);
  wearBump = -.004 * wet + .0007 * scum;
  if (wet > .3) wearRough = .06 + .5 * scum;
`

// The closet floor: a grey cement screed, worn pale where feet go, cut into bays by dirty joints, with its fall to
// the drain read from the water lying round it and the tide marks it dries to.
const screed = `
  float room = step(-5., wearAt.x);
  float left = mix(-6.2, -4.9, room);
  vec2 drain = vec2(mix(-5.27, -3.97, room), 2.55);
  float grit = wNoise(wearAt * 130.), broad = wFbm(wearAt * 4.3 + 2.);
  diffuseColor.rgb = diffuseColor.rgb * .7 + vec3(.042, .037, .028) * (.4 + .9 * broad + .7 * grit);
  diffuseColor.rgb *= 1. - .5 * smoothstep(.48, .68, wFbm(wearAt * 7.7 + 13.));
  float feet = 1. - smoothstep(.1, .45, length((wearAt.xz - vec2(left + .55, 2.2)) * vec2(1.3, .8)) + (broad - .5) * .4);
  diffuseColor.rgb *= 1. + .35 * feet * smoothstep(.3, .7, wFbm(wearAt * 19.));
  float jitter = (wFbm(wearAt * 23.) - .5) * .012;
  float joint = min(abs(wearAt.z - 2.36 + jitter), abs(wearAt.x - left - .55 - jitter) + step(2.36, wearAt.z));
  float cut = 1. - smoothstep(.003, .008, joint);
  float away = length(wearAt.xz - drain) + (wFbm(wearAt * 6.5) - .5) * .3;
  float water = 1. - smoothstep(.25, .36, away);
  float mark = smoothstep(.39, .41, away) * (1. - smoothstep(.42, .47, away));
  diffuseColor.rgb *= mix(vec3(1.), vec3(.36, .34, .28), water);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.085, .065, .035), mark * .55);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.02, .017, .012), cut * .85);
  float edge = min(min(wearAt.x - left, left + 1.1 - wearAt.x), min(wearAt.z - 1.85, 3.05 - wearAt.z));
  diffuseColor.rgb *= mix(.3, 1., smoothstep(.02, .17, edge + (broad - .5) * .08));
  wearBump = -.004 * cut + .0014 * wFbm(wearAt * 34.) + .0005 * grit - .003 * water;
  wearRough = mix(.82, .08, water);
`

// The pan's step: the same screed, darker, its arris knocked pale and black grime in the angle round its foot.
const step = (floor: number) => `
  float h = wearAt.y - ${floor.toFixed(3)};
  float grit = wNoise(wearAt * 130.), broad = wFbm(wearAt * 8. + 2.);
  diffuseColor.rgb *= (.55 + .6 * broad) * (.85 + .3 * grit);
  diffuseColor.rgb *= 1. - .55 * smoothstep(.45, .65, wFbm(wearAt * 17. + 9.)) * (1. - smoothstep(.0, .02, h));
  float knock = smoothstep(.54, .6, wFbm(wearAt * 29.)) * smoothstep(.022, .032, h) * (1. - smoothstep(.2, .7, wearUp.y));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.24, .21, .16) * (.7 + .6 * grit), knock);
  wearBump = .0018 * wFbm(wearAt * 36.) + .0005 * grit - .002 * knock;
  wearRough = .8;
`

// The varnished seat and lid: figured hardwood under a hard gloss, rubbed through to pale timber where thighs and
// hands go, with fine scratches that break the highlight.
const varnish = (floor: number) => `
  float h = wearAt.y - ${floor.toFixed(3)};
  float ring = 1. - step(.45, h);
  float grain = wFbm(wearAt * vec3(95., 95., 7.) + 2.5 * wFbm(wearAt * vec3(7., 7., 3.)));
  float pore = wNoise(wearAt * vec3(900., 900., 90.));
  diffuseColor.rgb *= .3 + 1.25 * grain + .2 * pore;
  diffuseColor.rgb = diffuseColor.rgb * 2.4 + vec3(.028, .011, .003);
  float worn = smoothstep(.5, .64, wFbm(wearAt * 15. + 4.) + (wFbm(wearAt * 70.) - .5) * .12) * ring * smoothstep(.4, .9, wearUp.y)
    * (1. - smoothstep(2.6, 2.66, wearAt.z) * .6);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .11, .05) * (.7 + .6 * grain), worn * .85);
  float scratch = smoothstep(.77, .86, wNoise(vec3(wearAt.x * 60. + wearAt.z * 190., wearAt.y * 50., wearAt.z * 45. - wearAt.x * 150.)));
  diffuseColor.rgb *= 1. + scratch * .5;
  wearRough = .09 + worn * .5 + scratch * .25;
  wearBump = .00025 * grain - .0005 * worn;
`

// The low plinth under a seated pan, where the squat pan was taken up: newer, paler cement than the floor round it.
const plinth = `
  float grit = wNoise(wearAt * 140.);
  diffuseColor.rgb = diffuseColor.rgb * 1.7 + vec3(.05, .046, .036) * (.6 + .8 * grit);
  wearRough = .75;
`

// The dumpling works' door: flour wiped off the cooks' hands round the pull, and settled along the ledge.
const floured = (floor: number) => `
  float h = wearAt.y - ${floor.toFixed(3)};
  float grab = length(vec2((wearAt.z - 2.42) * 1.3, h - 1.12)) + (wFbm(wearAt * 24.) - .5) * .22;
  float print = (1. - smoothstep(.04, .2, grab)) * smoothstep(.46, .66, wFbm(wearAt * 47. + 8.));
  float ledge = smoothstep(1.14, 1.155, h) * (1. - smoothstep(1.158, 1.17, h)) * smoothstep(.3, .6, wFbm(wearAt * 33.));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .58, .48), max(print * .75, ledge * .85));
  if (print > .3) wearRough = .95;
`

// The dumpling works' squat pan: urine scale thickening toward the outlet, a brown tide line where water stands, the
// flush's rust track from the inlet, crazed glaze and chips through the rim. wc.py sets the pan at z 2.62.
const scaledPan = (floor: number) => `
  float h = wearAt.y - ${floor.toFixed(3)};
  float dx = wearAt.x - (wearAt.x < -5. ? -5.65 : -4.35), dz = wearAt.z - 2.62;
  float broad = wFbm(wearAt * 24.), fine = wNoise(wearAt * 210.);
  float scale = 1. - smoothstep(.035, .17, length(vec2(dx * 1.2, (dz - .11) * .75)) + (broad - .5) * .12);
  float tide = (1. - smoothstep(.0015, .005, abs(h - .066 + (broad - .5) * .014))) * smoothstep(.3, .6, wNoise(wearAt * 37.));
  float flush = (1. - smoothstep(.006, .045, abs(dx + (wNoise(wearAt * vec3(60., 20., 9.)) - .5) * .035))) * smoothstep(.08, .2, dz) * (.45 + .55 * fine);
  float craze = (1. - smoothstep(.004, .016, abs(wNoise(wearAt * 48. + 7.) - .5))) * smoothstep(.35, .65, broad);
  float chip = smoothstep(.69, .71, wFbm(wearAt * 41. + 5.)) * smoothstep(.094, .1, h);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.66, .46, .2), scale * (.65 + .35 * fine));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .11, .035), max(tide * .75, flush * .6));
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.55, .44, .3), craze * .6);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.045, .028, .018), chip);
  wearRough = .09 + .4 * max(scale * broad, tide) + .7 * chip;
  wearBump = .0005 * scale * fine - .0012 * chip;
`

// Its step and footrests: grime packed between the ribs, their crowns polished by soles, and flour walked in from the
// work floor, thickest where the feet come up onto the step.
const flouredStep = (floor: number) => `
  float h = wearAt.y - ${floor.toFixed(3)};
  float cx = wearAt.x < -5. ? -5.65 : -4.35;
  float rest = step(.091, h) * step(.16, abs(wearAt.x - cx));
  float crown = rest * smoothstep(.12, .124, h);
  float grime = rest * (1. - smoothstep(.112, .122, h));
  vec2 sole = vec2((abs(wearAt.x - cx) - .17) / .06, (wearAt.z - 2.39) / .11);
  float print = (1. - smoothstep(.7, 1.15, length(sole) + (wFbm(wearAt * 31.) - .5) * .8))
    * (.55 + .45 * smoothstep(-.3, .3, sin(wearAt.z * 330.))) * smoothstep(.3, .65, wNoise(wearAt * 140.));
  float dust = smoothstep(.56, .74, wFbm(wearAt * 19. + 4.)) * (1. - smoothstep(2.32, 2.62, wearAt.z));
  diffuseColor.rgb *= 1. - .55 * grime;
  diffuseColor.rgb *= 1. + .35 * crown;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.6, .56, .46), max(print * .75, dust * .5) * step(.5, wearUp.y));
  if (crown > .5) wearRough = .38;
  if (print > .3) wearRough = .95;
`

// Its cistern: crazed ware, and on the lid the flour that hangs in the works' air, with one hand's wipe through it.
const flouredCistern = (floor: number) => `
  float h = wearAt.y - ${floor.toFixed(3)};
  float dx = wearAt.x - (wearAt.x < -5. ? -5.65 : -4.35);
  float craze = 1. - smoothstep(.004, .015, abs(wNoise(wearAt * 36.) - .5));
  float lid = step(1.595, h) * smoothstep(.6, .9, wearUp.y);
  float wipe = (1. - smoothstep(.02, .045, abs(wearAt.z - 2.89 - (dx - .1) * .35))) * smoothstep(.02, .07, dx);
  float dust = lid * smoothstep(.3, .7, wFbm(wearAt * 17.) + (wNoise(wearAt * 260.) - .5) * .35) * (1. - .85 * wipe);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.6, .5, .34), craze * .45);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.66, .62, .52), dust * .85);
  if (dust > .25) wearRough = .95;
`

// The pull and the foot of its cord, grey-brown from wet and floury hands.
const thumbed = (floor: number) => `
  float h = wearAt.y - ${floor.toFixed(3)};
  float low = (1. - smoothstep(1.02, 1.2, h)) * step(wearAt.x, (wearAt.x < -5. ? -5.65 : -4.35) - .28);
  float paste = step(.66, wNoise(wearAt * 190.)) * low;
  diffuseColor.rgb *= mix(vec3(1.), vec3(.5, .4, .28), low * (.5 + .5 * wFbm(wearAt * 80.)));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.58, .54, .44), paste * .7);
  if (low > .5) wearRough = .5;
`

// The grate and its flange: orange-brown rust, not the black of the cistern's iron.
const rustedGrate = `
  float rusty = wFbm(wearAt * 120.);
  diffuseColor.rgb = mix(vec3(.07, .045, .03), vec3(.2, .085, .028), smoothstep(.35, .7, rusty));
  wearRough = .55;
  wearMetal = .1;
`

// Wet brass and pipe: green bloom in the angles, chalk where drops dry, and dull patches breaking the shine.
const tarnish = `
  float green = smoothstep(.55, .72, wFbm(wearAt * 45.)) * (1. - smoothstep(-.2, .8, wearUp.y));
  float chalk = smoothstep(.6, .75, wFbm(wearAt * 63. + 5.));
  float dull = wFbm(wearAt * 19. + 2.);
  diffuseColor.rgb *= .6 + .75 * dull;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.09, .2, .15), green * .75);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.55, .53, .45), chalk * .65);
  wearRough = clamp(.2 + dull * .45 + .4 * max(green, chalk), 0., 1.);
  wearBump = .0008 * chalk * wNoise(wearAt * 170.);
`

// The vent's cement and iron: soot drawn through with the draught, pale broken arrises and lime.
const sooted = `
  float soot = smoothstep(.35, .7, wFbm(wearAt * 23.));
  float grit = wNoise(wearAt * 160.);
  diffuseColor.rgb *= (.55 + .8 * wFbm(wearAt * 55. + 3.)) * (.85 + .3 * grit);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.02, .017, .013), soot * .6);
  wearBump = .0012 * wFbm(wearAt * 80.) + .0004 * grit;
`

// Peeling walls given depth. Where the picture shows bare patches the paint round them stands proud: it throws a
// shadow into the patch below its edge, its curled lip catches the light, and grit shows in the old plaster.
const flaking = `
  #ifdef USE_MAP
  {
    vec3 luma = vec3(.2126, .7152, .0722);
    float here = dot(texture2D(map, vMapUv).rgb, luma);
    float up = dot(texture2D(map, vMapUv + vec2(0., .0042)).rgb, luma);
    float down = dot(texture2D(map, vMapUv - vec2(0., .003)).rgb, luma);
    float paint = smoothstep(.13, .3, here);
    float shadow = (1. - paint) * smoothstep(.14, .32, up);
    float lip = paint * (1. - smoothstep(.1, .27, down));
    float blister = wFbm(wearAt * 11.);
    diffuseColor.rgb *= 1. - .6 * shadow;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.72, .69, .58), lip * .75);
    diffuseColor.rgb *= 1. + (1. - paint) * (wNoise(wearAt * 120.) - .5) * .5;
    wearBump = .0035 * paint + .0016 * lip + .003 * smoothstep(.55, .8, blister) * paint + (1. - paint) * .0012 * wFbm(wearAt * 75.);
  }
  #endif
`

// Pictures laid on the toilet parts, over each floor's own wear.
const pictures: Record<string, (floor: number) => [RegExp, Painting]> = {
  basin: () => [/wc-enamel/, { picture: 'basinglaze', span: .42, mix: .5 }],
  cistern: () => [/wc-cistern/, { picture: 'cisternscale', span: [.55, .8], mix: .65 }],
  door: floor => [/wc-door/, { picture: 'doorpaint', span: [1.3, 2.05], origin: [0, floor], mix: .72, mode: 'colour' }],
  // The drain's cement collar takes the floor's own picture, or it reads as a black hole in it.
  drain: () => [/wc-floor/, { picture: 'toiletscreed', span: 1.15, mix: .85 }],
  floor: () => [/wc-floor/, { picture: 'toiletscreed', span: 1.15, mix: .85 }],
  pan: () => [/wc-pan/, { picture: 'squatglaze', span: .48, mix: .75 }],
  walls: floor => [/wc-wall/, { picture: 'wallpeel', span: [1.05, 1.75], origin: [.2, floor], mix: .72, mode: 'colour', then: 'diffuseColor.rgb *= vec3(.95, .93, .84);' }],
}

// Per floor and part.
const own = (floor: number): Record<string, Skin[]> => ({
  basin: [[/wc-(enamel|blue)/, enamelChips]],
  ceiling: [[/wc-ceil/, ceilingMould]],
  cistern: [[/wc-(cistern|flushpaint|knob)/, limescale(floor)]],
  // On 9/F the wear's sharp relief printed black specks up close, and the boards carry enough of their own.
  door: [[/wc-door/, handledDoor(floor) + (floor === floorY(9) ? 'wearBump = 0.;' : '')]],
  drain: [[/wc-floor/, screed + '{' + wetDrain + '}'], [/wc-iron/, limescale(floor)]],
  floor: [[/wc-(floor|fillet)/, screed]],
  pan: [[/wc-plinth/, step(floor + .05)]],
  seated: [[/wc-joinery-seat/, varnish(floor + .05)], [/wc-floor/, plinth]],
  shower: [[/wc-(brass|galv|tapred)/, tarnish]],
  vent: [[/wc-(louvre|mortar|reveal\d|newswad|tinpatch)/, sooted]],
  walls: [[/wc-wall/, flaking]],
  bucket: [[/wc-(plastic|scoop)/, oldPlastic(floor + .05)], [/wc-plastic/, sunned(floor)]],
})
// 1/F keeps the Blender parts as they were made.
const floors: Record<number, number> = Object.fromEntries([2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => [n, floorY(n)]))
const skins: Record<number, Record<string, Skin[]>> = Object.fromEntries(Object.entries(floors).map(([n, y]) => [n, own(y)]))

export function dressWash(group: T.Object3D, name: string, n: number) {
  const part = name.replace(/\d$/, '')
  for (const [materials, glsl] of skins[n]?.[part] ?? []) weather(group, part + n + materials.source, glsl, m => materials.test(m))
  if (floors[n] && pictures[part]) {
    const [materials, painting] = pictures[part](floors[n])
    paint(group, painting, m => materials.test(m))
  }
  // 6/F is the dumpling works. Flour goes on last, over the door's paint.
  if (n === 6 && part === 'door') weather(group, 'flourdoor', floured(floors[n]), m => /wc-door/.test(m))
  if (n === 6 && part === 'pan') {
    weather(group, 'scaledpan', scaledPan(floors[n]), m => /wc-pan/.test(m))
    weather(group, 'flourstep', flouredStep(floors[n]), m => /wc-(plinth|footrest)/.test(m))
  }
  if (n === 6 && part === 'cistern') {
    weather(group, 'flourcistern', flouredCistern(floors[n]), m => /wc-cistern/.test(m))
    weather(group, 'thumbed', thumbed(floors[n]), m => /wc-(knob|cord)/.test(m))
  }
}
