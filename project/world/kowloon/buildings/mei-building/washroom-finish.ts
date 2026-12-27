import * as T from 'three'
import { weathered } from '../../../../components/architecture/b1-parts/weather'
import { washTile } from '../../../../components/plumbing/wash-corner/tile'

// The finishes of the tiled wash rooms upstairs, worn in world space so no two rooms are marked alike.

// Glazed tiles in a wet closet: limescale runs, brown film low down, black growth in the joints by the floor.
const tileWear = (floor: number) => `
  float h = wearAt.y - ${floor.toFixed(3)};
  vec3 at = wearAt;
  float broad = wFbm(at * 4. + 7.);
  float low = 1. - smoothstep(.02, .5, h + (broad - .5) * .4);
  float run = smoothstep(.56, .72, wFbm(at * vec3(34., 2.2, 34.))) * smoothstep(.35, .8, wFbm(at * 2.3 + 3.));
  float black = (1. - smoothstep(.0, .14, h + (wNoise(at * 26.) - .5) * .09)) * smoothstep(.3, .65, wFbm(at * 31.));
  diffuseColor.rgb *= mix(vec3(1.), vec3(.84, .78, .62), smoothstep(.4, .75, broad) * .7);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.55, .45, .28), low * .8);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.55, .5, .38), run * .35);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.025, .028, .018), black * .85);
  wearBump = .0005 * wNoise(at * 24.) + .0006 * black * wNoise(at * 140.);
  wearRough = clamp(.16 + .3 * broad + .5 * max(low, run), 0., 1.);
`

// The wet floor: the same film, water lying dark and glossy in patches, grime along the foot of each wall.
const floorWear = (floor: number, west: number, east: number, north: number, south: number) => `
  float edge = min(min(wearAt.x - ${west.toFixed(3)}, ${east.toFixed(3)} - wearAt.x), min(wearAt.z - ${north.toFixed(3)}, ${south.toFixed(3)} - wearAt.z));
  float broad = wFbm(wearAt * 4.2 + ${floor.toFixed(1)});
  float water = smoothstep(.55, .62, wFbm(wearAt * 3.1 + 11.));
  diffuseColor.rgb *= .62 + .5 * broad;
  diffuseColor.rgb *= mix(vec3(.32, .27, .18), vec3(1.), smoothstep(.0, .13, edge + (broad - .5) * .12));
  diffuseColor.rgb *= 1. - .35 * water;
  wearBump = .0008 * wFbm(wearAt * 60.) * (1. - water);
  wearRough = mix(.7, .07, water);
`

// Distemper brushed over cement plaster above the tiles: flaked to the grey coat in patches, a tide line where the
// damp climbs from the dado, black mould under the ceiling and in the angles, brown runs from the slab above.
const distemper = (floor: number, west: number, east: number, north: number, south: number) => `
  float h = wearAt.y - ${floor.toFixed(3)};
  vec3 at = wearAt;
  float broad = wFbm(at * 2.6 + 4.);
  float field = wFbm(at * 4.7 + 17.) + (wFbm(at * 19.) - .5) * .16 + .07 * smoothstep(2., 2.5, h);
  float bare = smoothstep(.585, .597, field);
  float lip = smoothstep(.562, .583, field) * (1. - bare);
  float grit = wNoise(at * 150.);
  diffuseColor.rgb *= .8 + .4 * broad;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.23, .21, .17) * (.65 + .5 * grit + .4 * wFbm(at * 40.)), bare);
  diffuseColor.rgb *= 1. + .22 * lip;
  float tide = h - 1.4 - .34 * wFbm(at * 5.5 + 9.);
  float damp = 1. - smoothstep(-.02, .03, tide);
  diffuseColor.rgb *= mix(vec3(1.), vec3(.7, .6, .4), damp * .75);
  diffuseColor.rgb *= 1. - .3 * (1. - smoothstep(.004, .02, abs(tide)));
  float run = smoothstep(.6, .75, wFbm(at * vec3(26., 1.4, 26.) + 5.)) * smoothstep(1.7, 2.45, h);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.22, .13, .05), run * .55);
  float gapX = min(at.x - ${west.toFixed(3)}, ${east.toFixed(3)} - at.x), gapZ = min(at.z - ${north.toFixed(3)}, ${south.toFixed(3)} - at.z);
  float corner = max(gapX, gapZ);
  float reach = max(smoothstep(2.12, 2.5, h + (broad - .5) * .35), 1. - smoothstep(.02, .2, corner + (broad - .5) * .12));
  float colony = wFbm(at * 11. + 5.) * .55 + wFbm(at * 46.) * .45;
  float mould = smoothstep(.62 - reach * .2, .7 - reach * .17, colony) * reach;
  diffuseColor.rgb *= 1. - .3 * reach;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.018, .022, .015), mould * .92);
  wearBump = .0022 * (1. - bare) + .0012 * lip + .0018 * bare * wFbm(at * 70.) + .0016 * broad;
  wearRough = .94;
`

// Cream, faded green and faded blue: what a household could buy by the tin.
const washes = ['#b9b09a', '#96a794', '#8fa0a6']

type Box = { west: number, east: number, north: number, south: number }
const paints = new Map<number, T.MeshStandardMaterial>()
export function washFinishes(inner: Box, floor: number, seed: number) {
  const { west, east, north, south } = inner, room = floor.toFixed(2) + ':' + west.toFixed(2)
  const tone = seed % washes.length
  if (!paints.has(tone)) paints.set(tone, new T.MeshStandardMaterial({ color: washes[tone], roughness: .94 }))
  return {
    tile: (w: number, h: number) => weathered(washTile(w, h), 'wc-tile' + floor.toFixed(2), tileWear(floor)),
    floor: (w: number, d: number) => weathered(washTile(w, d, true), 'wc-floor' + room, floorWear(floor, west, east, north, south)),
    paint: weathered(paints.get(tone)!, 'wc-paint' + room, distemper(floor, west, east, north, south)),
  }
}
