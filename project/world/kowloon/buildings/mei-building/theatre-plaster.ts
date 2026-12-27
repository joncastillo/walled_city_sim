// The walls and partitions of the 7/F operating room above the tiled dado: old oil distemper gone yellow, smoke under
// the slab, damp that has soaked through from the washroom and run down from the ceiling stains, plaster blown to the
// render, and cracks from the corners of the openings. No photo shows this room: all of it is inferred.
import { floorY, toiletDoor } from './plan'
import { sideHome } from './rooms/side-home'
import { doorHead } from './rooms/module'
import { glsl as n, type theatreRoom } from './theatre-room'

/** GLSL for weathered(), painting from 'from' metres above the floor to the slab on faces that pass 'inside'. */
export function theatrePlaster({ main, floor, ceiling, washroom }: NonNullable<ReturnType<typeof theatreRoom>>, inside: string, from: number) {
  const tall = ceiling - floor, door = sideHome.door!, [lane] = sideHome.windows
  const washDoor = (washroom.west + washroom.east) / 2
  // A crack climbing from a corner of an opening: on the face at 'at' across, from 'u' along it, leaning 'way'.
  const crack = (side: boolean, at: number, u: number, h: number, way: number) => `
      line = min(line, abs((u - ${n(u)}) * ${n(way)} - (v - ${n(h)}) * .7 + jag) + 1. - step(abs(wearAt.${side ? 'x' : 'z'} - ${n(at)}), .03)
        * ${side ? '' : '(1. - '}float(side)${side ? '' : ')'} * step(${n(h)}, v) * step(v, ${n(h + .34)}));`
  const cracks = [
    crack(true, main.east, main.north + door.from, doorHead, -1),
    crack(true, main.east, main.north + door.to, doorHead, 1),
    crack(false, main.south, main.west + lane.from, lane.head, -1),
    crack(false, main.south, main.west + lane.to, lane.head, 1),
    crack(false, washroom.north, washDoor - toiletDoor / 2, doorHead, -1),
    crack(false, washroom.north, washDoor + toiletDoor / 2, doorHead, 1),
  ].join('')
  return `{
    float v = wearAt.y - ${n(floor)};
    // The washroom's own side of its partitions is left alone.
    float inWash = step(${n(washroom.west + .02)}, wearAt.x) * step(${n(washroom.north + .02)}, wearAt.z);
    if (${inside} > .5 && inWash < .5 && v > ${n(from)} && v < ${n(tall + .01)} && abs(wearUp.y) < .5) {
      bool side = abs(wearUp.x) > abs(wearUp.z);
      float u = side ? wearAt.z : wearAt.x, wall = side ? wearAt.x * 3. + wearUp.x : wearAt.z * 3. + wearUp.z + 40.;
      float broad = wFbm(vec3(u * 1.4, v * 1.4, wall)), mid = wFbm(vec3(u * 6., v * 6., wall + 3.));
      float brush = wFbm(vec3(u * 24., v * 3.5, wall + 5.)), sand = wNoise(vec3(u * 170., v * 170., wall));
      vec3 tone = mix(vec3(.4, .42, .31), vec3(.55, .53, .39), clamp(broad * 1.6 - .3, 0., 1.)) * (.86 + .28 * brush);
      // Touched up in patches from another tin.
      tone = mix(tone, vec3(.55, .56, .47), smoothstep(.6, .63, wFbm(vec3(u * 1.9, v * 2.6, wall + 13.))) * .7);
      // Smoke and steam gather under the slab; dust lies on the dado's cap.
      tone = mix(tone, vec3(.21, .15, .07), smoothstep(${n(tall - .55)}, ${n(tall)}, v + (mid - .5) * .3) * .75);
      tone *= 1. - .35 * (1. - smoothstep(${n(from)}, ${n(from + .07)}, v + (mid - .5) * .05));
      // Corners no cloth reaches.
      float corner = side ? min(abs(u - ${n(main.north)}), abs(u - ${n(main.south)})) : min(abs(u - ${n(main.west)}), abs(u - ${n(main.east)}));
      tone *= 1. - .3 * (1. - smoothstep(0., .2, corner + (mid - .5) * .12));
      // Water from the two stains in the ceiling (theatre-surfaces.ts) runs down the walls under them.
      float run = 0.;
      for (int k = 0; k < 2; k++) {
        vec2 at = k == 0 ? vec2(${n(main.east - .9)}, ${n(washroom.north - .15)}) : vec2(${n(main.west + .35)}, ${n(main.north + .35)});
        float near = 1. - smoothstep(.2, .75, length(wearAt.xz - at) + (wFbm(vec3(u * 9., v * 1.5, wall + 17.)) - .5) * .5);
        float foot = ${n(tall)} - near * .95 + (mid - .5) * .25;
        run = max(run, smoothstep(foot - .02, foot + .02, v) * step(.02, near));
      }
      // The shower soaks through the washroom's partitions and stands above the tiles in a ragged tide.
      float washWall = max(step(abs(wearAt.z - ${n(washroom.north)}), .02) * step(${n(washroom.west - .02)}, wearAt.x),
        step(abs(wearAt.x - ${n(washroom.west)}), .02) * step(${n(washroom.north - .02)}, wearAt.z));
      float top = ${n(from + .06)} + .42 * wFbm(vec3(u * 3.3, wall, 19.)) + .05 * mid;
      float soak = washWall * (1. - smoothstep(top - .02, top + .02, v));
      float damp = max(run, soak);
      tone *= mix(vec3(1.), vec3(.62, .52, .34), damp * (.6 + .4 * mid));
      // A brown rim where each wetting dried, with white salts furring it.
      float rim = max(run * (1. - run) * 4., washWall * (1. - smoothstep(.006, .022, abs(v - top))));
      tone = mix(tone, vec3(.17, .095, .03), rim * .8);
      float salt = washWall * smoothstep(.09, .02, abs(v - top + .05)) * smoothstep(.56, .72, wFbm(vec3(u * 34., v * 34., wall)));
      tone = mix(tone, vec3(.66, .63, .54), salt);
      tone = mix(tone, vec3(.03, .04, .022), damp * smoothstep(.6, .75, wFbm(vec3(u * 19., v * 19., wall + 23.))) * .8);
      // Plaster blown, mostly where it has been wet: a lifted lip of paint, grey render, and brick in the deepest.
      float torn = wFbm(vec3(u * 3.2, v * 3.8, wall + 29.)) * .8 + wFbm(vec3(u * 15., v * 15., wall)) * .2 + damp * .075;
      float bare = smoothstep(.657, .664, torn), lip = smoothstep(.642, .657, torn) * (1. - bare), deep = smoothstep(.71, .717, torn);
      tone = mix(tone, vec3(.62, .6, .47), lip * .5);
      tone = mix(tone, mix(vec3(.2, .18, .14), vec3(.31, .28, .21), mid) * (.75 + .5 * sand), bare);
      float course = floor(v / .065);
      float brick = step(.01, fract(v / .065) * .065) * step(.01, fract(u / .22 + course * .5) * .22);
      tone = mix(tone, mix(vec3(.24, .21, .16), vec3(.23, .085, .045) * (.8 + .4 * sand), brick), deep);
      // Hair cracks across the field, and wider ones from the corners of the door and windows.
      // Drawn out up the wall and broken often, so they read as cracks and not as loops.
      float hair = (1. - smoothstep(.0008, .0035, abs(wFbm(vec3(u * 4.2 + v * 1.3, v * 1.1, wall + 31.)) - .5))) * smoothstep(.55, .7, wNoise(vec3(u * 2.6, v * 3.4, wall)));
      float line = 1., jag = (mid - .5) * .09;${cracks}
      float split = max(hair * .5, 1. - smoothstep(.0015, .0045, line)) * (1. - bare);
      tone = mix(tone, vec3(.08, .06, .035), split * .8);
      // Flyspecks and old splashes.
      tone = mix(tone, vec3(.09, .05, .025), step(.87, wNoise(vec3(u * 75., v * 75., wall))) * step(.55, broad) * .6);
      diffuseColor.rgb = tone;
      wearRough = mix(mix(.72, .5, damp), .96, max(bare, salt));
      wearBump = brush * .0007 + lip * .0022 - bare * (.0035 - sand * .0008) - deep * .003 - split * .001 + salt * sand * .001;
    }
  }`
}
