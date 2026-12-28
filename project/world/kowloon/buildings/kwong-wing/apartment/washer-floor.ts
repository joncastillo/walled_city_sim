import { bays, corridor, doorZ, lot, toiletEnd, toiletSide } from '../plan'
import { washer } from './layouts/washer'

// Use the same local metres as living(). The wear is inferred from the
// furniture layout. Keep the shared slab's scanned tile joints and normals.
const west = corridor + .05
const north = bays[1][0] + .05
const machine = washer.items.find(([name]) => name === 'washer')!
const metres = (n: number) => n.toFixed(5)

export const washerFloor = `
  {
    vec2 p = hallWorld.xz - vec2(${metres(west)}, ${metres(north)});
    vec2 room = vec2(${metres(lot.east - west)}, ${metres(bays[1][1] - .05 - north)});
    vec2 washCorner = p - vec2(${metres(toiletEnd + .03 - west)}, ${metres(toiletSide(1) + .03 - north)});
    if (abs(hallWorld.y - hallLimits.z) < .002 && wall < .1 &&
        all(greaterThanEqual(p, vec2(0.))) && all(lessThan(p, room)) && max(washCorner.x, washCorner.y) >= 0.) {
      // Stop dirt at the jambs, leaving the entrance and toilet doorway clear.
      float entry = ${metres(doorZ(1) - north)};
      float jamb = max(0., .42 - abs(p.y - entry));
      float westEdge = length(vec2(p.x, jamb));
      float opening = max(0., .34 - abs(p.x - .56));
      float corner = length(max(washCorner, vec2(0.)) + vec2(opening, 0.));
      float margin = min(min(westEdge, corner), min(p.y, min(room.x - p.x, room.y - p.y)));
      float dust = 1. - smoothstep(.006, .15, margin + .09 * (age - .5) + .035 * (grit - .5));

      // Feet turn past the toilet and follow the narrow gap north of the bunk.
      float route = mix(entry, 1.76, smoothstep(.18, 1.69, p.x));
      float track = abs(p.y - route + .18 * (shelter - .5));
      float polish = (1. - smoothstep(.07, .43, track)) * (.54 + .46 * age) * (1. - dust);

      // Broken deposits along the washer base collect more in porous grout.
      vec2 offset = abs(p - vec2(${machine[1]}, ${machine[2]})) - vec2(${machine[4] / 2}, ${machine[5] / 2});
      float apron = length(max(offset, vec2(0.)));
      float residue = (1. - smoothstep(.015, .31, apron + .16 * (age - .5))) *
        smoothstep(.32, .68, .52 * grit + .31 * age + .17 * scratch);
      float joint = smoothstep(.29, .415, pigment.g / max(.003, pigment.r));
      float glaze = 1. - joint;
      diffuseColor.rgb *= 1. + .13 * polish * glaze - (.24 + .18 * joint) * dust;
      diffuseColor.rgb *= mix(vec3(1.), vec3(.87,.81,.71), dust);
      diffuseColor.rgb += diffuse * residue * (.065 + .15 * joint);
      roughnessFactor = mix(roughnessFactor, .86, .77 * joint);
      roughnessFactor = clamp(roughnessFactor + .12 * dust + .14 * residue - .15 * polish * glaze, .21, .97);
    }
  }
`
