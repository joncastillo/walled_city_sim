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

// Which parts of the finish a mesh can show: the ceiling's, the floor's within 6 cm of it, and the tiles' on it.
type Shows = { ceiling: boolean, floor: boolean, tiles: boolean }

// Looks at every triangle: how high it reaches and whether it faces up or down there. Building the whole finish for
// each of 160 materials took the graphics driver 113 of the 130 seconds of the start (2026-12-25), and a cup on a
// table can never be ceiling or floor. The margins are wider than the limits in the finish itself.
function whatShows(mesh: T.Mesh, floor: number, shows: Shows) {
  const { position, normal } = mesh.geometry.attributes, index = mesh.geometry.index
  let still = !!normal && !(mesh instanceof T.InstancedMesh) && !mesh.morphTargetInfluences && !mesh.geometry.userData.live
  for (let at: T.Object3D | null = mesh; at; at = at.parent) if (at.userData.live) still = false
  if (!still) return void (shows.ceiling = shows.floor = shows.tiles = true)
  const point = new T.Vector3(), turn = new T.Matrix3().setFromMatrix4(mesh.matrixWorld)
  const heights = new Float32Array(position.count), facings = new Float32Array(position.count)
  for (let i = 0; i < position.count; i++) {
    heights[i] = point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld).y - floor
    facings[i] = point.fromBufferAttribute(normal, i).applyMatrix3(turn).normalize().y
  }
  const corners = index?.count ?? position.count
  for (let i = 0; i < corners; i += 3) {
    const [a, b, c] = [i, i + 1, i + 2].map(k => index ? index.getX(k) : k)
    const low = Math.min(heights[a], heights[b], heights[c]), high = Math.max(heights[a], heights[b], heights[c])
    if (high > 2.25 && Math.min(facings[a], facings[b], facings[c]) < -.02) shows.ceiling = true
    if (Math.max(facings[a], facings[b], facings[c]) < .02) continue
    if (low < .08 && high > -.08) shows.floor = true
    if (low < .01 && high > -.01) shows.tiles = true
  }
}

const surfaces = (floor: number, feet: T.Box3[], tiled: boolean, shows: Shows) => `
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
    ${shows.ceiling ? `bool overhead = wearUp.y < -.7 && h > 2.3;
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
    } else` : ''} if (wood > .5) {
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
    ${tiled && shows.tiles ? vinyl : ''}
    // Contact: the floor round each foot, and whatever rises out of it.
    ${shows.floor ? `float shade = 0., d;
    ${contact(floor, feet)}
    float onFloor = flat_ * (1. - smoothstep(.02, .06, abs(h)));
    diffuseColor.rgb *= 1. - .55 * shade * onFloor;` : 'float onFloor = 0.;'}
    float foot = (1. - smoothstep(.0, .2, h + (wFbm(wearAt * 17.) - .5) * .16)) * (1. - onFloor);
    diffuseColor.rgb *= 1. - .45 * foot;
    ${shows.floor ? `if (onFloor > .5) {
      // Screed walked pale between the furniture, with old spills.
      diffuseColor.rgb *= .8 + .45 * wFbm(wearAt * 1.7 + 6.);
      float spill = smoothstep(.66, .69, wFbm(wearAt * 4.6 + 13.));
      diffuseColor.rgb *= 1. - .35 * spill;
      diffuseColor.rgb *= 1. + .35 * step(.82, wNoise(wearAt * 55.));
      wearBump += .0012 * wFbm(wearAt * 29.);
    }` : ''}
  }
`

/** Call once the room's furniture stands and is lit. `pieces` are what stands on this floor. */
export function wearHome(root: T.Object3D, floor: number, pieces: T.Object3D[], tiled = false) {
  root.updateMatrixWorld(true)
  const feet = pieces.map(p => new T.Box3().setFromObject(p))
    .filter(b => b.min.y - floor < .12 && b.max.x - b.min.x < 2.4 && b.max.z - b.min.z < 2.4)
  const bounds = new T.Box3(), worn = new Map<T.Material, { meshes: T.Mesh[], shows: Shows }>()
  root.traverse(o => {
    if (!(o instanceof T.Mesh) || o instanceof T.SkinnedMesh || Array.isArray(o.material) || !o.material.visible) return
    const m = o.material
    if (!(m instanceof T.MeshStandardMaterial || m instanceof T.MeshLambertMaterial) || m.transparent || m.userData.fresh) return
    for (let at: T.Object3D | null = o; at; at = at.parent) if (at.userData.person) return
    bounds.setFromObject(o)
    if (bounds.max.y < floor - .1 || bounds.min.y > floor + 3) return
    // Decided for all meshes of a material together, so that they can still be merged and drawn at once.
    let wear = worn.get(m)
    if (!wear) worn.set(m, wear = { meshes: [], shows: { ceiling: false, floor: false, tiles: false } })
    wear.meshes.push(o)
    whatShows(o, floor, wear.shows)
  })
  for (const [material, { meshes, shows }] of worn) {
    const parts = Object.entries(shows).filter(([, shown]) => shown).map(([part]) => part).join('+')
    const finish = weathered(material, 'home' + n(floor) + parts, surfaces(floor, feet, tiled, shows))
    for (const mesh of meshes) mesh.material = finish
  }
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
