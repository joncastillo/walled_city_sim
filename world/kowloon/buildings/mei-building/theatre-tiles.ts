// The walls of the 7/F operating room: painted plaster (theatre-plaster.ts) over a pale green tiled dado, so it can
// be hosed and wiped. No photo shows this room: the 152 mm glazed tiles, their moulded green cap and their wear are
// an analogue of period clinics.
import * as T from 'three'
import { finishUnder, weathered } from '../../../../components/architecture/b1-parts/weather'
import { theatrePlaster } from './theatre-plaster'
import { glsl as n, theatreRoom } from './theatre-room'

const tile = .152, rows = 10, high = tile * rows

export function tileTheatre(building: T.Object3D, walls: T.Material[]) {
  const room = theatreRoom()
  if (!room) return
  const { main, back, floor } = room
  // Only the faces inside the room: a partition's far face stands further out.
  const inside = `step(${n(main.west - .03)}, wearAt.x) * step(wearAt.x, ${n(main.east + .03)}) * step(${n(back.north - .03)}, wearAt.z) * step(wearAt.z, ${n(main.south + .03)})
    * max(step(${n(main.north - .03)}, wearAt.z), step(wearAt.x, ${n(back.east + .03)}))`
  // Where water has run for years: [x, z] of each basin.
  const basins = [[main.west, main.north + 1.2], [main.west, main.north + 4.7], [main.east, main.north + 2]]
  const wet = basins.map(([x, z]) => `wet = max(wet, smoothstep(.34, .12, abs(wearAt.z - ${n(z)}) + (wFbm(vec3(wearAt.z * 14., v * 2., 5.)) - .5) * .2) * step(abs(wearAt.x - ${n(x)}), .1) * smoothstep(.95, .75, v));`).join('\n')
  const dado = `{
    float v = wearAt.y - ${n(floor)};
    if (${inside} > .5 && v > 0. && v < ${n(high + .012)} && abs(wearUp.y) < .5) {
      bool side = abs(wearUp.x) > abs(wearUp.z);
      float u = side ? wearAt.z : wearAt.x, wall = side ? wearAt.x * 3. + wearUp.x : wearAt.z * 3. + wearUp.z + 40.;
      vec2 q = vec2(u, v) / ${n(tile)}, id = floor(q), f = fract(q);
      // A course of tiles was never set quite true.
      f += (vec2(wHash(vec3(id, floor(wall) + 1.)), wHash(vec3(id, floor(wall) + 2.))) - .5) * .014;
      float pick = wHash(vec3(id, floor(wall) + 3.)), shade = wHash(vec3(id, floor(wall) + 4.));
      float gap = min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)) * ${n(tile)};
      float glaze = smoothstep(.0009, .002, gap), crown = smoothstep(.0009, .007, gap);
      float soil = wFbm(vec3(u * 3.1, v * 3.1, wall)), speck = wFbm(vec3(u * 90., v * 90., wall));
      vec3 green = mix(vec3(.27, .45, .34), vec3(.36, .54, .42), shade);
      // Where one broke, a white one or a darker green from another batch went in.
      if (pick > .975) green = vec3(.62, .6, .5); else if (pick > .955) green = vec3(.15, .3, .22);
      green *= .93 + .14 * wFbm(vec3(u * 11., v * 11., wall + 7.));
      // Crazed glaze holds the dirt.
      float craze = (1. - smoothstep(.0, .012, abs(wNoise(vec3(q * 4.3, wall)) - .5))) * step(.82, wHash(vec3(id, floor(wall) + 5.)));
      green = mix(green, vec3(.13, .12, .07), craze * .55);
      // Corners knocked off to the biscuit.
      vec2 corner = min(f, 1. - f) * ${n(tile)};
      float chip = step(.9, wHash(vec3(id, floor(wall) + 6.))) * (1. - smoothstep(.011, .013, length(corner) + (wNoise(vec3(q * 17., wall)) - .5) * .014));
      vec3 grout = mix(vec3(.3, .27, .2), vec3(.07, .055, .035), clamp(smoothstep(.35, .65, soil) + smoothstep(.4, .0, v), 0., 1.));
      vec3 tone = mix(grout, green, glaze);
      tone = mix(tone, vec3(.33, .25, .16) * (.7 + .6 * speck), chip);
      // Grease and splashes, heaviest along the foot where the mop throws them.
      float foot = smoothstep(.34, .02, v + (soil - .5) * .2);
      tone = mix(tone, vec3(.1, .075, .04), foot * .65);
      tone = mix(tone, vec3(.16, .11, .05), smoothstep(.56, .78, soil) * .3);
      tone = mix(tone, vec3(.1, .03, .02), smoothstep(.74, .78, wFbm(vec3(u * 27., v * 27., wall + 9.))) * smoothstep(.55, .75, wFbm(vec3(u * 2., v * 2., wall + 11.))) * .8);
      // Lime and rust run down below each basin, in uneven streaks.
      float wet = 0.;
      ${wet}
      float run = smoothstep(.5, .72, wFbm(vec3(u * 55., v * 3.5, 13.)));
      tone = mix(tone, vec3(.6, .55, .4), wet * smoothstep(.45, .7, wFbm(vec3(u * 23., v * 7., 17.))) * .45);
      tone = mix(tone, vec3(.23, .1, .025), wet * run * .75);
      float cap = step(${n(high - .048)}, v);
      if (cap > .5) {
        // The moulded cap, in short lengths.
        float joint = smoothstep(.001, .0022, min(fract(u / .152), 1. - fract(u / .152)) * .152);
        tone = mix(grout, vec3(.045, .14, .095) * (.85 + .3 * wHash(vec3(floor(u / .152), wall, 1.))), joint);
        tone = mix(tone, vec3(.3, .25, .16), smoothstep(.68, .75, wFbm(vec3(u * 40., v * 40., 19.))) * .8);
        glaze = joint;
      }
      diffuseColor.rgb = tone;
      wearRough = mix(.85, .16 + foot * .4 + smoothstep(.55, .75, soil) * .2, glaze * (1. - chip));
      // Rounded tile edges, the cap standing proud in a half round.
      wearBump = cap > .5 ? sin(clamp((v - ${n(high - .048)}) / .06, 0., 1.) * 3.14159) * .011 : crown * .0014 - chip * .0016;
    }
  }`
  const plaster = theatrePlaster(room, inside, high + .012)
  const space = new T.Box3(new T.Vector3(main.west, floor, back.north), new T.Vector3(main.east, room.ceiling - .05, main.south)), box = new T.Box3()
  for (const o of building.children) {
    if (!(o instanceof T.Mesh) || !box.setFromObject(o).intersectsBox(space)) continue
    // The stair's walls have already taken their damp (stair-wear.ts), so look for the finish under it.
    if (!Array.isArray(o.material) && walls.includes(finishUnder(o.material))) o.material = weathered(weathered(o.material, 'theatre-dado', dado), 'theatre-plaster', plaster)
  }
}
