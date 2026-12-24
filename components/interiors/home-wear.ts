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


// Printed vinyl tiles laid on the family's screed, 23 cm square (inferred: the usual cheap floor of the time). Scuffed
// dull along the ways people walk, dirt in the joints, and here and there a tile broken or gone.
const vinyl = `
    {
      vec2 at = wearAt.xz, cell = floor(at / .23), in_ = fract(at / .23);
      bool inRoom = at.x > -8.35 && at.x < -1.6 && at.y > -2.03 && at.y < 2.9 && !(at.y > 1.8 && at.x > -6.25 && at.x < -3.75);
      if (inRoom && flat_ > .5 && abs(h) < .0035) {
        float own = wHash(vec3(cell, 3.)), check = mod(cell.x + cell.y, 2.);
        float edge = min(min(in_.x, 1. - in_.x), min(in_.y, 1. - in_.y)) * .23;
        vec3 tileColour = mix(vec3(.108, .042, .03), vec3(.225, .18, .1), check);
        // Replacements from another box, and each tile faded its own amount.
        if (own > .955) tileColour = vec3(.07, .11, .08);
        tileColour *= .84 + .32 * wHash(vec3(cell, 9.));
        // The printed marbling, turned from tile to tile.
        vec2 way = check > .5 ? vec2(70., 14.) : vec2(14., 70.);
        float vein = wFbm(vec3(at * way, own * 9.));
        tileColour *= .76 + .5 * vein;
        // Walked ways: from the stair past the table to the beds, and to the stove.
        vec2 a = at - vec2(-4.6, -.3);
        float path = min(length(vec2(a.x * .42, a.y * 1.5)), length(vec2((at.x + 4.1) * 1.6, (at.y + .9) * .8)));
        float walked = (1. - smoothstep(.25, 1.3, path + .7 * (wFbm(vec3(at * 4., 1.)) - .5)));
        tileColour = mix(tileColour, vec3(.17, .145, .11) * (.8 + .5 * vein), walked * .78);
        // Grime trodden in over years, in clouds that pay the tiles no heed.
        float soil = smoothstep(.4, .72, wFbm(vec3(at * 2.4, 11.)) + .12 * (wNoise(vec3(at * 23., 3.)) - .5));
        tileColour = mix(tileColour, vec3(.035, .027, .018), soil * .55);
        // Dirt in the joints and toward the walls.
        float joint = 1. - smoothstep(.0012, .0045, edge);
        float wallward = 1. - smoothstep(.0, .55, min(min(at.x + 8.35, -1.6 - at.x), min(at.y + 2.03, 2.9 - at.y)));
        tileColour *= (1. - .7 * joint) * (1. - .5 * wallward * wFbm(vec3(at * 7., 4.)));
        // Black heel scuffs.
        tileColour *= 1. - .5 * step(.74, wFbm(vec3(at.x * 9. + 3. * wNoise(vec3(at * 3., 2.)), at.y * 38., 6.)));
        // Gone: the old glue and screed show. Broken: a corner short.
        float gone = step(.965, wHash(vec3(cell, 17.))) + step(.9, wHash(vec3(cell, 23.))) * step(in_.x + in_.y, .35 + .2 * wNoise(vec3(at * 40., 5.)));
        diffuseColor.rgb = gone > .5 ? diffuseColor.rgb * (1. + .8 * step(.55, wNoise(vec3(at * 70., 8.)))) : tileColour;
        wearRough = gone > .5 ? .95 : mix(.38, .75, max(walked, wFbm(vec3(at * 5., 2.))));
        wearBump += gone > .5 ? -.002 : -.0008 * joint;
      }
    }
`


// The family's walls and the washroom partitions: a gloss oil-paint dado in the usual pale green to hand height,
// yellowed limewash above (inferred), then what years do to both. Tested by plane, so furniture keeps its own look.
const walls = `
    {
      vec3 at = wearAt;
      bool facing = abs(wearUp.y) < .3;
      bool west = facing && wearUp.x > .7 && abs(at.x + 8.35) < .012 && at.z > -2.04 && at.z < 3.06;
      bool east = facing && wearUp.x < -.7 && abs(at.x + 1.6) < .012 && at.z > -2.04 && at.z < 3.06;
      bool north = facing && wearUp.z > .7 && abs(at.z + 2.03) < .012 && at.x > -8.36 && at.x < -1.59;
      bool south = facing && wearUp.z < -.7 && (abs(at.z - 1.8) < .012 || abs(at.z - 3.05) < .012) && at.x > -8.36 && at.x < -1.59;
      if ((west || east || north || south) && h > .0 && h < 2.6) {
        float u = west || east ? at.z : at.x;
        vec3 plaster = diffuseColor.rgb;
        float lum = dot(plaster, vec3(.3, .55, .15));
        float line = 1.16 + .012 * wNoise(vec3(u * 3., 1., 1.));
        float below = 1. - smoothstep(line - .004, line + .004, h);
        // Paint chipped away: more of it low down, where stools and feet knock.
        float chips = wFbm(at * 6.5 + 41.) + .16 * (wFbm(at * 31.) - .5) + .08 * (1. - smoothstep(.1, .7, h));
        float chipped = smoothstep(.655, .665, chips);
        float lip = smoothstep(.635, .655, chips) * (1. - chipped);
        vec3 dado = mix(plaster, vec3(lum) * vec3(.58, .98, .8), .88) * (.9 + .2 * wNoise(vec3(u * 14., h * 2., 4.)));
        vec3 upper = plaster * vec3(1.08, 1., .83);
        vec3 wall = mix(upper, dado, below);
        wall = mix(wall, plaster * vec3(.82, .76, .66), chipped) * (1. - .35 * lip);
        // The brushed border along the top of the dado.
        wall = mix(wall, vec3(.09, .035, .025), (1. - smoothstep(.008, .012, abs(h - line - .014))) * (1. - chipped) * .85);
        // Backs, heads and hands: a dark greasy band, broken along its length.
        float hands = (1. - smoothstep(.05, .3, abs(h - 1.02))) * smoothstep(.45, .7, wFbm(vec3(u * 2.2, h * 4., 8.)));
        wall *= mix(vec3(1.), vec3(.66, .55, .4), hands * .7);
        // Water coming through at the top, run down in streaks, with its brown edge.
        float run = wFbm(vec3(u * 7., h * .9, at.x + at.z)) + .35 * (smoothstep(1.3, 2.5, h) - 1.) + .16 * (wFbm(vec3(u * 1.3, 2., 9.)) - .5) + .06;
        float leak = smoothstep(.5, .6, run);
        wall *= mix(vec3(1.), vec3(.8, .66, .46), leak * .6);
        wall *= 1. - .3 * leak * (1. - smoothstep(.6, .63, run));
        // Damp risen from the floor, green-black along its ragged tide.
        float tide = .12 + .24 * wFbm(vec3(u * 2.6, 3., 1.));
        float damp = 1. - smoothstep(tide - .03, tide + .03, h);
        wall = mix(wall, wall * vec3(.42, .45, .34), damp);
        wall *= 1. - .6 * damp * step(.6, wNoise(at * 45.));
        // Frying fat and smoke above the stove.
        if (north) {
          float smoke = 1. - smoothstep(.15, 1.1, length(vec2((at.x + 4.) * 1.25, (h - 1.6) * .6)) + .45 * (wFbm(at * 5.) - .5));
          wall *= mix(vec3(1.), vec3(.5, .38, .22), smoke);
        }
        diffuseColor.rgb = wall;
        wearRough = mix(.92, .42, below * (1. - chipped) * (1. - damp));
        wearBump += .0009 * (below - chipped) * (1. - damp);
      }
    }
`

const surfaces = (floor: number, feet: T.Box3[], tiled: boolean) => `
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
    ${tiled ? walls + vinyl : ''}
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
export function wearHome(root: T.Object3D, floor: number, pieces: T.Object3D[], tiled = false) {
  root.updateMatrixWorld(true)
  const feet = pieces.map(p => new T.Box3().setFromObject(p))
    .filter(b => b.min.y - floor < .12 && b.max.x - b.min.x < 2.4 && b.max.z - b.min.z < 2.4)
  const glsl = surfaces(floor, feet, tiled), bounds = new T.Box3()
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
