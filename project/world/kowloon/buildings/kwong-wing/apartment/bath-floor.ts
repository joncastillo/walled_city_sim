import { bays, corridor, doorZ, lot, toiletEnd, toiletSide } from '../plan'
import { bath } from './layouts/bath'

// Inferred wear in 1A. Use living()'s origin and the existing tile scan.
const west = corridor + .05
const north = bays[0][0] + .05
const tub = bath.items.find(([name]) => name === 'tub')!
const bunk = bath.items.find(([name]) => name === 'tubebunk')!
const metres = (n: number) => n.toFixed(5)

export const bathFloor = `
  {
    vec2 p = hallWorld.xz - vec2(${metres(west)}, ${metres(north)});
    vec2 room = vec2(${metres(lot.east - west)}, ${metres(bays[0][1] - .05 - north)});
    vec2 washCorner = p - vec2(${metres(toiletEnd + .03 - west)}, ${metres(toiletSide(0) + .03 - north)});
    if (abs(hallWorld.y - hallLimits.z) < .002 && wall < .1 &&
        all(greaterThanEqual(p, vec2(0.))) && all(lessThan(p, room)) && max(washCorner.x, washCorner.y) >= 0.) {
      // Dust stays along the walls but thins out between the jambs.
      float entry = ${metres(doorZ(0) - north)};
      float jamb = length(vec2(p.x, max(0., .42 - abs(p.y - entry))));
      float opening = max(0., .34 - abs(p.x - .56));
      float corner = length(max(washCorner, vec2(0.)) + vec2(opening, 0.));
      float edgeDist = min(min(jamb, corner), min(p.y, min(room.x - p.x, room.y - p.y)));
      float dust = 1. - smoothstep(.008, .16, edgeDist + .11 * (age - .5) + .038 * (grit - .5));
      float joint = smoothstep(.29, .415, pigment.g / max(.003, pigment.r));

      // The path bends around the toilet wall, then passes north of the bunk.
      float aisle = ${metres(bunk[2] - bunk[5] / 2 - .66)};
      float route = mix(entry, aisle, smoothstep(.64, 2.18, p.x));
      float traffic = abs(p.y - route + .22 * (shelter - .5));
      float buff = (1. - smoothstep(.05, .48, traffic)) * (1. - dust) * (.45 + .55 * grit);

      // Water wicks along the joints beyond the 280 mm foot in bath/tub.ts.
      // Leave a broken chalky fringe where the outer patches have dried.
      float radius = length(p - vec2(${tub[1]}, ${tub[2]}));
      float contactShade = 1. - smoothstep(.278, .326, radius);
      float reach = .36 + .23 * (age - .5) + .12 * (grit - .5) + .035 * (scratch - .5);
      float front = radius - reach - joint * .068;
      float wet = 1. - smoothstep(-.045, .018, front);
      float trace = (1. - smoothstep(.002, .019, abs(front - .024))) * smoothstep(.39, .7, scratch);
      diffuseColor.rgb *= mix(vec3(1.), vec3(.68,.61,.52), dust);
      diffuseColor.rgb *= 1. + .18 * buff * (1. - joint) - .47 * contactShade;
      diffuseColor.rgb *= mix(vec3(1.), vec3(.67,.71,.74) - .19 * joint, wet);
      diffuseColor.rgb += diffuse * trace * (.13 + .16 * joint);
      float dry = mix(roughnessFactor - .13 * buff, .87, joint);
      roughnessFactor = mix(clamp(dry + .16 * dust + .13 * trace, .23, .96), .14 + .37 * joint + .09 * grit, wet);
    }
  }
`
