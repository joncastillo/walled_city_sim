// Wear for the two lived-in upper floors: the family home (5/F) and the dumpling works (6/F).
// Laid over the shell and furniture by world position, so meshes and baked UVs stay as they are.
// It reads each surface's own colour to tell timber, steel, enamel and cloth apart.
import * as T from 'three'
import { weathered } from '../architecture/b1-parts/weather'
import { flourFloor } from './flour-floor'

const n = (v: number) => v.toFixed(3)

// A soft dark patch under and behind each standing piece, where light does not reach and dirt collects.
function contact(floor: number, feet: T.Box3[]) {
  return feet.map(b => `
    d = length(max(abs(wearAt.xz - vec2(${n((b.min.x + b.max.x) / 2)}, ${n((b.min.z + b.max.z) / 2)})) - vec2(${n((b.max.x - b.min.x) / 2 - .04)}, ${n((b.max.z - b.min.z) / 2 - .04)}), 0.));
    shade = max(shade, 1. - smoothstep(0., .2, d));`).join('')
}

const surfaces = (floor: number, feet: T.Box3[]) => `
  float h = wearAt.y - ${n(floor)};
  if (h > -.12 && h < 3.02) {
    vec3 c = diffuseColor.rgb;
    float hi = max(c.r, max(c.g, c.b)), lo = min(c.r, min(c.g, c.b));
    float chroma = (hi - lo) / max(hi, .001);
    float grit = wNoise(wearAt * 140.), broad = wFbm(wearAt * 3.1 + ${n(floor)});
    float flat_ = smoothstep(.7, .9, wearUp.y), upright = 1. - smoothstep(.3, .6, abs(wearUp.y));
    float wood = step(c.b * 1.25, c.g) * step(c.g * 1.15, c.r) * step(hi, .36) * smoothstep(.12, .3, h);
    float steel = step(chroma, .22) * step(.12, hi) * step(hi, .36);
    float pale = step(.42, hi) * step(chroma, .4);
    float dyed = step(.38, chroma) * (1. - wood);
    bool overhead = wearUp.y < -.7 && h > 2.3;
    if (overhead) {
      // The underside of the slab above: cast on rough boards, limewashed once, since then leaking and flaking.
      vec3 at = wearAt;
      float board = at.x / .17 + .12 * wNoise(at * 2.3);
      float seam = 1. - smoothstep(.012, .05, abs(fract(board) - .5) * -1. + .5);
      float tone = wHash(vec3(floor(board), 2., 7.));
      float fine_ = wFbm(at * 38.);
      // Limewash in patches, its edges ragged where it has come away from the grey concrete.
      float torn = wFbm(at * 2.1 + 21.) + .22 * (wFbm(at * 13.) - .5);
      float wash = smoothstep(.485, .5, torn);
      float lip = smoothstep(.47, .485, torn) * (1. - wash);
      vec3 bare = c * (.62 + .3 * tone + .3 * fine_) * (1. - .35 * seam);
      vec3 lime = c * vec3(1.2, 1.15, 1.02) * (.88 + .2 * fine_) * (1. - .12 * seam);
      diffuseColor.rgb = mix(bare, lime, wash) * (1. - .45 * lip);
      // Leaks from the floor above: brown inside a darker tide line, white salts at the worst.
      float damp = wFbm(at * vec3(1.25, 1., 1.25) + 33.) + .3 * smoothstep(1.2, 2.8, at.z) - .06;
      float stain = smoothstep(.55, .6, damp), tide = stain * (1. - smoothstep(.6, .625, damp));
      diffuseColor.rgb *= mix(vec3(1.), vec3(.86, .66, .43), stain);
      diffuseColor.rgb *= 1. - .42 * tide;
      diffuseColor.rgb *= 1. + 1.1 * smoothstep(.68, .74, damp) * step(.6, wNoise(at * 90.));
      // Cooking soot over the stove, and black mould where the damp sits.
      float soot = 1. - smoothstep(.2, 1.9, length(at.xz - vec2(-4., -1.75)) + .5 * (wFbm(at * 5.) - .5));
      diffuseColor.rgb *= 1. - .68 * soot;
      diffuseColor.rgb *= 1. - .6 * step(.66, wNoise(at * 34.)) * smoothstep(.56, .7, wFbm(at * 3. + 51.));
      wearBump += .0014 * wash + .0009 * fine_ - .001 * seam;
      // What the tube and the walls throw back up: the baked light leaves a slab this low all but black.
      wearShine = vec3(.05 + .16 / (1. + .35 * dot(at.xz - vec2(-5., .1), at.xz - vec2(-5., .1))));
    } else if (wood > .5) {
      // Figure along the board, darker pores, and pale rubbed patches.
      vec3 along = upright > .5 ? vec3(70., 4., 70.) : vec3(5., 70., 70.);
      float grain = wFbm(wearAt * along + 2. * wFbm(wearAt * 4.));
      diffuseColor.rgb *= .5 + 1.05 * grain;
      diffuseColor.rgb *= 1. + .5 * smoothstep(.6, .72, wFbm(wearAt * 11. + 4.));
      wearBump += .0005 * grain;
    } else if (steel > .5 && h > .06) {
      // Painted steel: rust freckles, run a little downward, and dull patches.
      float rust = smoothstep(.56, .68, wFbm(wearAt * vec3(34., 15., 34.) + 5.));
      diffuseColor.rgb *= .75 + .55 * broad;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.17, .065, .02) * (.6 + .8 * grit), rust * .8);
      wearBump += .0004 * rust;
    } else if (pale > .5 && h > .1) {
      // Enamel, paper and pale cloth: handled and yellowed in clouds, with a fine tooth.
      float soil = smoothstep(.45, .72, wFbm(wearAt * 9. + 8.));
      diffuseColor.rgb *= mix(vec3(1.), vec3(.74, .66, .5), soil * .8);
      diffuseColor.rgb *= .9 + .2 * grit;
      diffuseColor.rgb *= 1. - .6 * smoothstep(.78, .84, wNoise(wearAt * 75.)) * soil;
      wearBump += .0003 * grit;
    } else if (dyed > .5 && h > .1) {
      // Dyed cloth and plastic: faded where it catches the light, a woven fleck, soft creases.
      float fade = smoothstep(.4, .75, broad);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(c, vec3(.3, .55, .15))) * 1.25, fade * .4);
      diffuseColor.rgb *= 1. + .16 * (wNoise(wearAt * 320.) - .5) + .22 * (wNoise(wearAt * vec3(19., 8., 19.)) - .5);
      wearBump += .0022 * wNoise(wearAt * vec3(17., 9., 17.));
    }
    // Contact: the floor round each foot, and whatever rises out of it.
    float shade = 0., d;
    ${contact(floor, feet)}
    float onFloor = flat_ * (1. - smoothstep(.02, .06, abs(h)));
    diffuseColor.rgb *= 1. - .55 * shade * onFloor;
    float foot = (1. - smoothstep(.0, .2, h + (wFbm(wearAt * 17.) - .5) * .16)) * (1. - onFloor);
    diffuseColor.rgb *= 1. - .45 * foot;
    if (onFloor > .5) {
      // Screed walked pale between the furniture, with old spills.
      diffuseColor.rgb *= .8 + .45 * wFbm(wearAt * 1.7 + 6.);
      float spill = smoothstep(.66, .69, wFbm(wearAt * 4.6 + 13.));
      diffuseColor.rgb *= 1. - .35 * spill;
      diffuseColor.rgb *= 1. + .35 * step(.82, wNoise(wearAt * 55.));
      wearBump += .0012 * wFbm(wearAt * 29.);
    }
  }
`

/** Call once the room's furniture stands and is lit. `pieces` are what stands on this floor. */
export function wearHome(root: T.Object3D, floor: number, pieces: T.Object3D[]) {
  root.updateMatrixWorld(true)
  const feet = pieces.map(p => new T.Box3().setFromObject(p))
    .filter(b => b.min.y - floor < .12 && b.max.x - b.min.x < 2.4 && b.max.z - b.min.z < 2.4)
  // The second block is inside its own braces: both declare names of their own.
  const glsl = surfaces(floor, feet) + '{' + flourFloor(floor, pieces) + '}', bounds = new T.Box3()
  root.traverse(o => {
    if (!(o instanceof T.Mesh) || o instanceof T.SkinnedMesh || Array.isArray(o.material) || !o.material.visible) return
    const m = o.material
    if (!(m instanceof T.MeshStandardMaterial || m instanceof T.MeshLambertMaterial) || m.transparent || m.userData.fresh) return
    for (let at: T.Object3D | null = o; at; at = at.parent) if (at.userData.person) return
    bounds.setFromObject(o)
    if (bounds.max.y < floor - .1 || bounds.min.y > floor + 3) return
    o.material = weathered(m, 'home' + n(floor), glsl)
  })
}
