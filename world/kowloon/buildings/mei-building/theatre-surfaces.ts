// The floor and ceiling of the 7/F operating room, laid over the building's slabs by world position so the baked
// light stays. No photo shows this room: terrazzo with brass strips and yellowed distemper are analogues of period
// clinics.
import * as T from 'three'
import { weathered } from '../../../../components/architecture/b1-parts/weather'
import { tornGlsl, tornLevel } from './theatre-flakes'
import { glsl as n, theatreRoom } from './theatre-room'

export function surfaceTheatre(building: T.Object3D) {
  const room = theatreRoom()
  if (!room) return
  const { main, back, floor, ceiling, washroom } = room
  // Inside the room's L, short of the washroom that stands in its south-east corner.
  const inside = `float inMain = step(${n(main.west - .02)}, wearAt.x) * step(wearAt.x, ${n(main.east + .02)}) * step(${n(main.north)}, wearAt.z) * step(wearAt.z, ${n(main.south + .02)});
    float inBack = step(${n(back.west - .02)}, wearAt.x) * step(wearAt.x, ${n(back.east + .02)}) * step(${n(back.north - .02)}, wearAt.z) * step(wearAt.z, ${n(main.north)});
    float inWash = step(${n(washroom.west)}, wearAt.x) * step(${n(washroom.north)}, wearAt.z);
    float here = max(inMain * (1. - inWash), inBack);
    // Metres to the nearest wall, the washroom's two walls among them.
    float wide = wearAt.z < ${n(main.north)} ? ${n(back.east)} : ${n(main.east)};
    float edge = min(min(wearAt.x - ${n(main.west)}, wide - wearAt.x), min(wearAt.z - ${n(back.north)}, ${n(main.south)} - wearAt.z));
    edge = min(edge, max(${n(washroom.west)} - wearAt.x, ${n(washroom.north)} - wearAt.z));`

  const ground = `{
    ${inside}
    if (here > .5 && wearUp.y > .5 && abs(wearAt.y - ${n(floor)}) < .03) {
      vec2 p = wearAt.xz;
      float cloud = wFbm(vec3(p * 1.6, 3.)), soil = wFbm(vec3(p * 4.5, 7.));
      vec3 tone = mix(vec3(.17, .155, .125), vec3(.24, .22, .175), cloud);
      // Two sizes of stone chip ground flat into the cement: cream, grey-green, black and a little brick red.
      for (int k = 0; k < 2; k++) {
        vec2 q = p * (k == 0 ? 62. : 138.), cell = floor(q);
        float pick = wHash(vec3(cell, float(k) + 1.)), size = .22 + .3 * wHash(vec3(cell, 9.));
        vec2 off = fract(q) - .5 - (vec2(wHash(vec3(cell, 4.)), wHash(vec3(cell, 5.))) - .5) * (.9 - size);
        off += (vec2(wNoise(vec3(q * 3., 1.)), wNoise(vec3(q * 3., 2.))) - .5) * .35;
        float chip = (1. - smoothstep(size * .7, size, abs(off.x) * .8 + abs(off.y) * .7 + length(off) * .4)) * step(.25, pick);
        vec3 stone = pick > .8 ? vec3(.44, .4, .31) : pick > .6 ? vec3(.1, .14, .11) : pick > .42 ? vec3(.035, .032, .028) : pick > .33 ? vec3(.21, .065, .035) : vec3(.31, .29, .24);
        tone = mix(tone, stone, chip * .85);
      }
      // Brass dividing strips, laid with the floor, tarnished brown.
      vec2 bay = abs(fract((p - vec2(${n(main.west + .06)}, ${n(main.north + .11)})) / .82) - .5) * .82;
      float strip = 1. - smoothstep(.0035, .0055, .41 - max(bay.x, bay.y));
      tone = mix(tone, mix(vec3(.19, .12, .035), vec3(.09, .08, .04), soil), strip);
      // Settling has cracked it, from the door toward the drain and across one corner.
      float run = abs((p.y - ${n(main.north + 1.9)}) + (p.x - ${n(main.west)}) * .42 + (wFbm(vec3(p * 5., 11.)) - .5) * .34);
      float crack = (1. - smoothstep(.0012, .004, run)) * step(${n(main.west + 1.4)}, p.x);
      tone = mix(tone, vec3(.025, .02, .015), crack * .9);
      // Trodden grey round the table and from the door; wax and dirt left in the corners and along the walls.
      float walked = smoothstep(.95, .2, length((p - vec2(${n(main.west + 1.55)}, ${n(main.north + 2.7)})) * vec2(1., .6))) + smoothstep(.8, .1, length(p - vec2(${n(main.east - .35)}, ${n(main.north + .8)})));
      walked = clamp(walked * (.4 + soil), 0., 1.);
      tone = mix(tone, tone * .78 + vec3(.045, .038, .028), walked * .55);
      float skirt = 1. - smoothstep(.01, .16, edge + (soil - .5) * .12);
      tone = mix(tone, vec3(.05, .036, .022), skirt * .8);
      // Splashes dried round the basins and the foot of the table, and the tide the mop leaves.
      float spots = smoothstep(.71, .76, wFbm(vec3(p * 19., 13.))) * smoothstep(.45, .75, wFbm(vec3(p * 2.1, 17.)));
      tone = mix(tone, vec3(.075, .03, .02), spots * .7);
      float mop = wFbm(vec3(p * 2.7, 23.));
      tone *= 1. - .2 * (smoothstep(.02, .0, abs(mop - .53))) - .16 * smoothstep(.55, .75, mop);
      // Wet by the drain.
      float wet = smoothstep(.55, .2, length((p - vec2(${n(main.west + 2.08)}, ${n(main.north + 3.45)})) * vec2(1., .8)) + (soil - .5) * .55);
      diffuseColor.rgb = tone * (1. - .42 * wet) * 1.12;
      wearRough = mix(clamp(.3 + walked * .3 + skirt * .5 + spots * .2, 0., .9), .07, wet);
      wearBump = -crack * .0016 + strip * .0004 * (1. - wet);
    }
  }`

  const overhead = `{
    ${inside}
    if ((inMain + inBack) > .5 && wearUp.y < -.5 && abs(wearAt.y - ${n(ceiling)}) < .03) {
      vec2 p = wearAt.xz;
      float cloud = wFbm(vec3(p * 1.3, 31.)), tooth = wFbm(vec3(p * 38., 37.)), brush = wFbm(vec3(p.x * 3., p.y * 22., 41.));
      vec3 tone = mix(vec3(.5, .47, .39), vec3(.62, .59, .5), brush);
      // Years of the stove and cigarettes, thickest away from the window.
      tone = mix(tone, vec3(.3, .22, .12), smoothstep(.42, .78, cloud) * .65);
      // Water from the flat above: two stains with hard brown rims.
      for (int k = 0; k < 2; k++) {
        vec2 at = k == 0 ? vec2(${n(main.east - .9)}, ${n(washroom.north - .15)}) : vec2(${n(main.west + .35)}, ${n(main.north + .35)});
        float far = length(p - at) + (wFbm(vec3(p * 4.2, float(k) * 5. + 43.)) - .5) * .7;
        float soaked = 1. - smoothstep(.38, .42, far);
        float rim = soaked * smoothstep(.3, .39, far) + (1. - smoothstep(.006, .022, abs(far - .25))) * .5;
        tone = mix(tone, vec3(.34, .23, .1), soaked * .45);
        tone = mix(tone, vec3(.15, .085, .032), rim * .75);
        // Mould at the heart of each.
        tone = mix(tone, vec3(.035, .04, .025), smoothstep(.55, .72, wFbm(vec3(p * 16., 47.))) * (1. - smoothstep(.08, .3, far)));
      }
      // Distemper flaked to the grey screed, a lifted lip round each patch.
      float torn = ${tornGlsl};
      float bare = smoothstep(${n(tornLevel)}, ${n(tornLevel + .008)}, torn), lip = smoothstep(${n(tornLevel - .02)}, ${n(tornLevel)}, torn) * (1. - bare);
      tone = mix(tone, vec3(.72, .69, .6), lip * .8);
      tone = mix(tone, mix(vec3(.19, .17, .14), vec3(.27, .24, .19), tooth), bare);
      // Damp gathered where ceiling meets wall.
      tone = mix(tone, vec3(.09, .075, .048), (1. - smoothstep(.0, .2, edge + (cloud - .5) * .24)) * .7);
      // Hair cracks where the screed has shrunk: the joins of uneven cells, shaken so no run is straight, and only
      // in a few places.
      vec2 q = p * 5.5 + (vec2(wNoise(vec3(p * 14., 61.)), wNoise(vec3(p * 14., 63.))) - .5) * .3, cell = floor(q);
      float near = 8., next = 8.;
      for (int k = 0; k < 9; k++) {
        vec2 c = cell + vec2(float(k - k / 3 * 3), float(k / 3)) - 1.;
        float far = length(c + vec2(wHash(vec3(c, 71.)), wHash(vec3(c, 73.))) - q);
        if (far < near) { next = near; near = far; } else next = min(next, far);
      }
      float crack = (1. - smoothstep(.004, .014, next - near)) * smoothstep(.56, .7, wFbm(vec3(p * 1.7, 67.))) * (1. - bare);
      tone *= 1. - .3 * crack;
      diffuseColor.rgb = tone * (.9 + .2 * tooth);
      wearRough = .95;
      // Eased over a wider band than the colour: a sharp step breaks into square pixels.
      wearBump = tooth * .0012 - smoothstep(${n(tornLevel - .012)}, ${n(tornLevel + .028)}, torn) * .0016 - crack * .0005;
    }
  }`

  const box = new T.Box3()
  for (const o of building.children) {
    if (!(o instanceof T.Mesh) || Array.isArray(o.material) || !o.material.visible || !box.setFromObject(o).intersectsBox(room.bounds)) continue
    // Only the slabs: flat boxes .2 m deep at this floor and the one above.
    if (Math.abs(box.max.y - box.min.y - .2) > .005) continue
    if (Math.abs(box.max.y - floor) < .005) o.material = weathered(o.material, 'theatre-floor', ground)
    else if (Math.abs(box.min.y - ceiling) < .005) o.material = weathered(o.material, 'theatre-ceiling', overhead)
  }
}
