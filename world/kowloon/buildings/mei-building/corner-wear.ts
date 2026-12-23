// Extra wear for the sewing store behind the 3/F stair, laid over the shell's finishes (sewing-finish.ts).
import * as T from 'three'
import { weather } from '../../../../components/architecture/b1-parts/weather'

// Water through the slab: rings inside rings, each dried to a darker brown rim, green-black where it still sits
// against the walls, and the limewash dead matt everywhere else.
const ceiling = `
  vec2 p = wearAt.xz;
  float wobble = (wFbm(wearAt * 7.) - .5) * .2 + (wFbm(wearAt * 29.) - .5) * .045;
  float stain = 0., rim = 0.;
  vec3 leaks[3];
  leaks[0] = vec3(-7.75, -3.55, .36); leaks[1] = vec3(-6.55, -2.7, .27); leaks[2] = vec3(-6.4, -3.85, .2);
  for (int i = 0; i < 3; i++) {
    float d = length(p - leaks[i].xy) + wobble, far = leaks[i].z;
    for (int k = 0; k < 3; k++) {
      float edge = far * (1. - .27 * float(k));
      stain += (1. - smoothstep(edge - .012, edge, d)) * .3;
      rim += smoothstep(edge - .026, edge - .006, d) * (1. - smoothstep(edge - .004, edge + .006, d)) * (.9 - .2 * float(k));
    }
  }
  diffuseColor.rgb *= mix(vec3(1.), vec3(.74, .56, .34), clamp(stain, 0., 1.));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12, .065, .022), clamp(rim, 0., .85));
  float side = min(min(p.x + 8.35, -6.07 - p.x), min(p.y + 4.15, -2.15 - p.y));
  float mould = (1. - smoothstep(.02, .3, side + (wFbm(wearAt * 9.) - .5) * .25)) * smoothstep(.42, .66, wFbm(wearAt * 27.));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.018, .022, .014), mould * .85);
  wearRough = .96;
`

// The boarded door: paint split along the grain to an old cream coat and bare timber, black grime round the knob,
// and the foot kicked: dents, splintered paint and heel marks.
const door = `
  float h = wearAt.y - 8.32;
  float grain = wNoise(wearAt * vec3(240., 6., 240.));
  float low = 1. - smoothstep(.12, .48, h);
  float field = wFbm(wearAt * vec3(17., 5., 17.)) + (wFbm(wearAt * vec3(70., 18., 70.)) - .5) * .22 + .11 * low;
  float cream = smoothstep(.625, .638, field);
  float wood = smoothstep(.675, .688, field);
  float boot = smoothstep(.57, .62, wFbm(wearAt * vec3(22., 34., 16.) + 5.)) * low;
  float heel = smoothstep(.66, .72, wNoise(vec3(wearAt.z * 24. + h * 30., h * 150. - wearAt.z * 40., wearAt.x * 10.))) * (1. - smoothstep(.2, .38, h));
  float knob = length(vec2((wearAt.z + 2.88) * 1.3, h - .98)) + (wFbm(wearAt * 17.) - .5) * .22;
  float hand = (1. - smoothstep(.04, .27, knob)) * smoothstep(.25, .7, wFbm(wearAt * 33.));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .36, .22) * (.75 + .4 * grain), cream);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.15, .08, .038) * (.5 + grain), max(wood, boot));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.025, .02, .014), max(heel * .85, hand * .75));
  diffuseColor.rgb *= 1. - .45 * low * smoothstep(.3, .7, wFbm(wearAt * 12.));
  wearBump = -.001 * cream - .001 * wood - .0045 * boot + .0006 * grain * max(wood, boot);
  wearRough = mix(.5, .92, max(wood, boot));
  if (hand > .4) wearRough = .24;
`

// The bare concrete floor: laid in bays with dirty joints, a path walked pale and smooth from the door to the
// shelves and the window, grit and lint banked where no one treads.
const floor = `
  vec2 p = wearAt.xz;
  float broad = wFbm(wearAt * 3.7 + 7.), fine = wFbm(wearAt * 31.);
  float jitter = (wFbm(wearAt * 17.) - .5) * .016;
  float joint = min(abs(p.x + 7.22 + jitter), abs(p.y + 3.2 - jitter));
  float cut = 1. - smoothstep(.003, .009, joint);
  vec2 a = vec2(-7.22, -2.15), b = vec2(-7.15, -3.05), c = vec2(-6.6, -3.5);
  float t1 = clamp(dot(p - a, b - a) / dot(b - a, b - a), 0., 1.), t2 = clamp(dot(p - b, c - b) / dot(c - b, c - b), 0., 1.);
  float away = min(length(p - a - (b - a) * t1), length(p - b - (c - b) * t2)) + (broad - .5) * .3;
  float path = 1. - smoothstep(.1, .4, away);
  float side = min(min(p.x + 8.35, -6.07 - p.x), min(p.y + 4.15, -2.15 - p.y));
  float bank = (1. - smoothstep(.1, .6, side + (broad - .5) * .4));
  diffuseColor.rgb *= mix(.38, .62, broad) * mix(1., 2.1, path);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.07, .055, .037) * (.6 + .8 * fine), bank * .75);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.018, .014, .01), cut * .85);
  float lint = step(.8, wNoise(wearAt * vec3(160., 1., 45.))) * step(.62, wNoise(wearAt * 19.)) * bank;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33, .28, .22), lint * .7);
  wearBump = -.004 * cut + .0012 * fine * (1. - path) + .001 * bank * wNoise(wearAt * 120.);
  wearRough = mix(.92, .48, path);
`

// The bare plaster walls: no two stretches alike. Broad old limewash fading unevenly, trowelled cement repairs of
// different sizes, soot high up, damp at the foot, and long settlement cracks. All by world position, so the
// scan's repeat is broken up.
const walls = `
  float along = wearAt.x + wearAt.z * 1.37, h = wearAt.y - 8.32;
  vec2 q = vec2(along, h);
  float huge = wFbm(wearAt * 1.3 + 4.), mid = wFbm(wearAt * 3.1 + 17.);
  diffuseColor.rgb *= mix(.62, 1.3, smoothstep(.28, .72, huge));
  diffuseColor.rgb *= mix(vec3(1.), vec3(1.12, .92, .66), smoothstep(.48, .66, mid));
  float wash = smoothstep(.54, .555, wFbm(wearAt * 2.2 + 31.) + (wFbm(wearAt * 21.) - .5) * .16);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .41, .34) * (.75 + .5 * wFbm(wearAt * 13.)), wash * .72);
  float patching = smoothstep(.645, .655, wFbm(wearAt * 1.9 + 53.) + (wNoise(wearAt * 38.) - .5) * .05);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.13, .125, .11) * (.7 + .6 * wFbm(wearAt * 46.)), patching);
  float bend = along + (wFbm(vec3(h * 4., along * .7, 2.)) - .5) * .55 + h * .3;
  float crack = (1. - smoothstep(.0012, .004, abs(fract(bend / 1.13) - .5) * 1.13)) * step(.46, wFbm(wearAt * 1.7 + 8.));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.025, .02, .015), crack * .85);
  float damp = 1. - smoothstep(.22, .34, h - (mid - .5) * .6);
  diffuseColor.rgb *= mix(vec3(1.), vec3(.5, .46, .36), damp);
  diffuseColor.rgb *= mix(vec3(1.), vec3(.6, .55, .45), smoothstep(1.8, 2.5, h + (mid - .5) * .8));
  wearBump = .004 * patching + .0016 * wash - .003 * crack + .003 * wFbm(wearAt * 9.);
`

const skins: Record<string, string> = { 'sh3-cceil': ceiling, 'sh3-door': door, 'sh3-cfloor': floor, 'sh3-cwall': walls }

// The high window's iron bars seen hard against the daylight through the pressed glass, each with a lit edge.
const barred = `
  float across = mod(wearAt.x + 7.33 + .085, .17) - .085;
  float upright = 1. - smoothstep(.0095, .0112, abs(across));
  float h = wearAt.y - 9.52;
  float flat_ = max(1. - smoothstep(.0085, .0102, abs(h - .27)), 1. - smoothstep(.0085, .0102, abs(h - .648)));
  float bar = max(upright, flat_);
  float lit = upright * smoothstep(.004, .009, across) * (1. - flat_);
  diffuseColor.rgb *= 1. - .85 * bar;
  wearGlow = 1. - bar * (.93 - .3 * lit);
  float soot = 1. - smoothstep(.0, .14, mod(h + .02, .31));
  wearGlow *= 1. - .45 * soot * wFbm(wearAt * 23.);
  if (bar > .5) wearRough = .5;
`

export function wearStore(shell: T.Object3D) {
  for (const [material, glsl] of Object.entries(skins)) weather(shell, material, glsl, name => name === material)
  const window = shell.getObjectByName('sh2-corner-window')
  if (!window) return
  weather(window, 'sh3-bars', barred, name => name === 'sh3-glass')
  // A deep plaster surround stands the casements back from the face of the wall, with a board sill under them.
  let plaster: T.Material | undefined, stone: T.Material | undefined
  shell.getObjectByName('sh2-corner-walls')?.traverse(o => { if (o instanceof T.Mesh && o.material.name === 'sh3-cwall') plaster ??= o.material })
  window.traverse(o => { if (o instanceof T.Mesh && o.material.name === 'sh3-sill') stone ??= o.material })
  if (!plaster || !stone) return
  // Built in the shell's own frame, which is the 2/F's: it is lifted a storey with the rest.
  const block = (x0: number, x1: number, y0: number, y1: number, deep: number, finish: T.Material) => {
    const shape = new T.BoxGeometry(x1 - x0, y1 - y0, deep, 1, 1, 1)
    const uv = shape.attributes.uv, at = shape.attributes.position
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (at.getX(i) + at.getZ(i)) / 2.2 + x0, (at.getY(i) + at.getZ(i)) / 2.2)
    const mesh = new T.Mesh(shape, finish)
    mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, -4.15 + deep / 2)
    mesh.userData.excludeFromBake = true
    shell.add(mesh)
  }
  block(-7.54, -7.45, 6.8, 7.79, .085, plaster)
  block(-6.45, -6.405, 6.8, 7.79, .085, plaster)
  block(-7.45, -6.45, 7.7, 7.79, .085, plaster)
  block(-7.54, -6.405, 6.755, 6.8, .12, stone)
}
