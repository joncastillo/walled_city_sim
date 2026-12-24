// Wear for the two lived-in upper floors: the family home (5/F) and the dumpling works (6/F).
// Laid over the shell and furniture by world position, so meshes and baked UVs stay as they are.
// It reads each surface's own colour to tell timber, steel, enamel and cloth apart.
import * as T from 'three'
import { weathered } from '../architecture/b1-parts/weather'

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
    if (wood > .5) {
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
  const glsl = surfaces(floor, feet), bounds = new T.Box3()
  root.traverse(o => {
    if (!(o instanceof T.Mesh) || o instanceof T.SkinnedMesh || Array.isArray(o.material) || !o.material.visible) return
    const m = o.material
    if (!(m instanceof T.MeshStandardMaterial || m instanceof T.MeshLambertMaterial) || m.transparent) return
    for (let at: T.Object3D | null = o; at; at = at.parent) if (at.userData.person) return
    bounds.setFromObject(o)
    if (bounds.max.y < floor - .1 || bounds.min.y > floor + 3) return
    o.material = weathered(m, 'home' + n(floor), glsl)
  })
}

// The walls of a food works: oil paint to shoulder height, the kind that can be wiped down, with a brush line along
// the top. It has chipped to the old plaster, greyed with flour near the floor and gone brown by the stoves.
const dado = (floor: number, stove: [number, number]) => `
  float h = wearAt.y - ${n(floor)};
  if (abs(wearUp.y) < .4 && h > -.01) {
    float grit = wNoise(wearAt * 130.), broad = wFbm(wearAt * 2.3 + 4.);
    float top = 1.18 + (wNoise(wearAt * vec3(60., 0., 60.)) - .5) * .007;
    float chip = smoothstep(.66, .675, wFbm(wearAt * 8.) + .14 * (1. - smoothstep(0., .45, h)) + (wNoise(wearAt * 55.) - .5) * .07);
    float paint = (1. - step(top, h)) * (1. - chip);
    vec3 oil = vec3(.075, .135, .1) * (.72 + .55 * broad) * (.93 + .14 * grit);
    // Runs where water and fat have been wiped downwards.
    oil *= 1. - .3 * smoothstep(.55, .75, wFbm(wearAt * vec3(24., 2.2, 24.))) * (1. - smoothstep(.5, 1.1, h));
    diffuseColor.rgb = mix(diffuseColor.rgb, oil, paint);
    float line = 1. - smoothstep(.006, .01, abs(h - top));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.09, .028, .02), line * .85 * (1. - chip));
    // Flour thrown up from the boards and settled along the foot.
    float dust = (1. - smoothstep(.02, .3, h + (broad - .5) * .2)) * smoothstep(.35, .7, wFbm(wearAt * 17.));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.34, .31, .25), dust * .5);
    // Fat and smoke behind the stoves, rising above the paint.
    float near = length(wearAt.xz - vec2(${n(stove[0])}, ${n(stove[1])}));
    float fat = (1. - smoothstep(.45, 1.25, near + (broad - .5) * .5)) * smoothstep(.5, 1.1, h);
    diffuseColor.rgb *= mix(vec3(1.), vec3(.5, .34, .17), fat * (.55 + .45 * wFbm(wearAt * vec3(13., 4., 13.))));
    wearRough = mix(-1., mix(.36, .62, broad), paint);
    wearBump += .0005 * paint + .00025 * grit * paint - .0008 * chip * step(h, top);
  }
`

/** Paints the works' walls and partitions on one floor. Call after wearHome. `stove` is where the burners stand. */
export function paintWorks(root: T.Object3D, floor: number, stove: [number, number]) {
  root.updateMatrixWorld(true)
  const bounds = new T.Box3(), size = new T.Vector3()
  root.traverse(o => {
    if (!(o instanceof T.Mesh) || Array.isArray(o.material) || !o.material.visible || o.geometry.type !== 'BoxGeometry' || o.userData.leaf) return
    let wall = false
    for (let at: T.Object3D | null = o; at; at = at.parent) if (at.userData.doc === 'home-walls' || at.userData.doc === 'shop-washroom') wall = true
    if (!wall) return
    bounds.setFromObject(o).getSize(size)
    // Wall pieces of this storey: upright slabs, not rails, sills or lintels.
    if (bounds.min.y < floor - .3 || bounds.min.y > floor + .1 || size.y < .7 || Math.max(size.x, size.z) < .1) return
    o.material = weathered(o.material, 'dado' + n(floor), dado(floor, stove))
  })
}
