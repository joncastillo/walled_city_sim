// The ways worn into the 7/F operating room's terrazzo and the old stains on it, as GLSL for theatre-surfaces.ts.
// No photograph shows this room, so all of it is inferred, placed from the furniture in rooms/operating-room.
// Metres from the main room's north-west corner; the door is in the east wall, the corner room is at negative z.
import { glsl as n } from './theatre-room'

type Point = [number, number]
// From the door round the head of the table, down to the trolley, and into the corner behind the stair.
const ways: Point[][] = [
  [[3.3, .78], [2.2, 1.15], [1.3, 1.55], [.65, 2.2], [.65, 3.2]],
  [[2.2, 1.15], [2.3, 2.6], [1.9, 3.9], [1.2, 4.45], [.5, 4.6]],
  [[1.3, 1.55], [.5, 1.25]],
  [[3.3, .78], [2.3, .3], [1.75, -.6], [1.4, -1.55]],
]
// Dried spills as [x, z, radius, linear colour]: old blood at the foot of the table, iodine by the trolley.
const spills: [number, number, number, string][] = [
  [1.48, 3.82, .17, '.055,.012,.006'], [.82, 3.38, .09, '.065,.016,.007'], [1.78, 3.2, .06, '.055,.012,.006'],
  [1.5, 4.22, .12, '.14,.055,.008'], [.45, 2.3, .08, '.12,.05,.01'], [2.75, 1.95, .13, '.075,.05,.022'], [1.55, -1.5, .2, '.09,.062,.028'],
]
// Rust left in rings where steel stood wet: under the drip stand, the cylinder and the bin, and where they stood before.
const rings: [number, number, number][] = [[.25, 1.75, .13], [3.15, 3.62, .12], [3.14, 2.72, .13], [2.9, 4.25, .12], [.34, 1.95, .13]]
// The trolley's rubber wheels, run between the table and the wall.
const tracks: [Point, Point][] = [[[.9, 3.95], [2.05, 3.3]], [[1.08, 4.24], [2.23, 3.59]], [[2.05, 3.3], [2.32, 1.9]], [[2.23, 3.59], [2.62, 1.96]]]

const at = ([x, z]: Point) => `vec2(${n(x)}, ${n(z)})`
// Lowers 'name' to the distance from q to the segment from a to b.
const reach = (name: string, a: Point, b: Point) => `{ vec2 r = q - ${at(a)}, d = ${at([b[0] - a[0], b[1] - a[1]])};
  ${name} = min(${name}, length(r - d * clamp(dot(r, d) / dot(d, d), 0., 1.))); }`

/** 'paths' sets q, walked and lane on tone; 'stains' then adds the marks and sets marked. */
export function theatreWear(west: number, north: number) {
  const paths = `vec2 q = p - ${at([west, north])};
    float lane = 9.;
    {
      // Feet do not keep to a ruled line.
      vec2 stray = vec2(wNoise(vec3(p * 3.3, 71.)), wNoise(vec3(p * 3.3, 73.))) - .5;
      vec2 was = q;
      q += stray * .2 + (vec2(wNoise(vec3(p * 9., 75.)), wNoise(vec3(p * 9., 77.))) - .5) * .09;
      ${ways.flatMap(way => way.slice(1).map((b, i) => reach('lane', way[i], b))).join('\n')}
      q = was;
    }
    float walked = (1. - smoothstep(.02, .46, lane + (cloud - .5) * .22)) * clamp(.4 + soil, 0., 1.);
    // The polish is gone and the cement is grey with ground-in dirt; the chips show dimly through.
    tone = mix(tone, tone * .7 + vec3(.082, .073, .055), walked * .65);
    // What the feet push aside settles along either edge.
    tone *= 1. - .17 * smoothstep(.2, .4, lane) * (1. - smoothstep(.4, .66, lane)) * smoothstep(.4, .7, wFbm(vec3(p * 6., 81.)));
    // Short scratches from grit underfoot.
    float scratch = smoothstep(.77, .86, wNoise(vec3((p.x + p.y) * 9., (p.x - p.y) * 120., 79.)));
    tone = mix(tone, vec3(.31, .28, .22), scratch * walked * .5);`
  const stains = `float marked = 0.;
    {
      float rag = wFbm(vec3(p * 17., 29.)) - .5;
      ${spills.map(([x, z, r, colour]) => `{ float d = length(q - ${at([x, z])}) + rag * ${n(r * 1.5)};
        float fill = 1. - smoothstep(${n(r * .86)}, ${n(r)}, d);
        float rim = fill * smoothstep(${n(r * .62)}, ${n(r * .9)}, d);
        tone = mix(tone, vec3(${colour}), fill * .42 + rim * .45);
        marked = max(marked, fill); }`).join('\n')}
      // Drops thrown about the foot of the table and the surgeon's side.
      float near = max(smoothstep(.75, .15, length(q - ${at([1.4, 3.75])})), smoothstep(.5, .1, length(q - ${at([.75, 2.9])})));
      vec2 cell = floor(q * 31.), off = fract(q * 31.) - .5 - (vec2(wHash(vec3(cell, 83.)), wHash(vec3(cell, 89.))) - .5) * .5;
      float drop = step(.8, wHash(vec3(cell, 97.))) * (1. - smoothstep(.6, 1., length(off) / (.07 + .2 * wHash(vec3(cell, 101.)))));
      tone = mix(tone, vec3(.05, .011, .006), drop * near * .85);
      float rust = 9.;
      ${rings.map(([x, z, r]) => `rust = min(rust, abs(length(q - ${at([x, z])}) - ${n(r)}));`).join('\n')}
      float ring = (1. - smoothstep(.002, .022, rust + rag * .035)) * smoothstep(.3, .65, wNoise(vec3(p * 13., 91.)));
      tone = mix(tone, vec3(.16, .058, .012), ring * .85);
      float wheel = 9.;
      {
      vec2 was = q;
      q += (vec2(wNoise(vec3(p * 2.6, 105.)), wNoise(vec3(p * 2.6, 107.))) - .5) * .13;
      ${tracks.map(([a, b]) => reach('wheel', a, b)).join('\n')}
      q = was;
      }
      tone = mix(tone, vec3(.035, .03, .024), (1. - smoothstep(.004, .016, wheel)) * smoothstep(.46, .72, wNoise(vec3(p * 5., 103.))) * .45);
      // Lime crusted in a broken ring round the drain, and rust bled a little way from its frame.
      float drain = length(q - ${at([2.08, 3.45])}) + rag * .1;
      tone = mix(tone, vec3(.33, .3, .22), (1. - smoothstep(.008, .045, abs(drain - .17))) * smoothstep(.35, .7, soil) * .55);
      tone = mix(tone, vec3(.11, .048, .014), (1. - smoothstep(.09, .16, drain)) * .6);
    }`
  return { paths, stains }
}
