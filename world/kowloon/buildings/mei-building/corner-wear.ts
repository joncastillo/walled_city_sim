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

const skins: Record<string, string> = { 'sh3-cceil': ceiling }

export function wearStore(shell: T.Object3D) {
  for (const [material, glsl] of Object.entries(skins)) weather(shell, material, glsl, name => name === material)
}
