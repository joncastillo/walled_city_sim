// The screed floor of a small food workshop, as a wear layer (see architecture/b1-parts/weather): cement with
// trowel marks, cracks and two repairs, flour trodden about the benches with footprints through it, grease by the
// stoves and water by the sink. Everything is placed from the pieces that stand on it, so it moves with them.
// All of it is inferred.
import * as T from 'three'
import { random } from '../../../engine/objects'

const n = (v: number) => v.toFixed(3)

// Flour comes off these: [reach in metres, how thick].
const floury: Record<string, [number, number]> = {
  dumplingtable: [.95, .75], kneading: [1.25, 1], roller: [1.05, .9], floursacks: [.85, 1], packtable: [.6, .5],
}

type Spot = { x: number, z: number, w: number, d: number }
const spots = (pieces: T.Object3D[], kinds: (kind: string) => boolean) => pieces.flatMap(p => {
  const kind = String(p.userData.furnishing ?? '')
  if (!kinds(kind)) return []
  const b = new T.Box3().setFromObject(p)
  return [{ kind, x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2, w: (b.max.x - b.min.x) / 2, d: (b.max.z - b.min.z) / 2 }]
})

// Distance out from a piece's footprint.
const out = (s: Spot) => `length(max(abs(at - vec2(${n(s.x)}, ${n(s.z)})) - vec2(${n(s.w * .6)}, ${n(s.d * .6)}), 0.))`

// Soles that have walked from one bench to the next, carrying flour with them.
function footprints(from: Spot[]) {
  const r = random(17), code: string[] = []
  for (let i = 1; i < from.length; i++) {
    const a = from[i - 1], b = from[i], long = Math.hypot(b.x - a.x, b.z - a.z), dx = (b.x - a.x) / long, dz = (b.z - a.z) / long
    for (let k = 0, at = .25; at < long - .2 && k < 6; k++, at += .31) {
      const side = (k % 2 ? 1 : -1) * .09, turn = Math.atan2(dx, dz) + (r() - .5) * .4
      const x = a.x + dx * at - dz * side + (r() - .5) * .06, z = a.z + dz * at + dx * side + (r() - .5) * .06
      code.push(`q = mat2(${n(Math.cos(turn))}, ${n(Math.sin(turn))}, ${n(-Math.sin(turn))}, ${n(Math.cos(turn))}) * (at - vec2(${n(x)}, ${n(z)}));
      print_ = max(print_, ${n(.55 + r() * .45)} * max(1. - smoothstep(.75, 1.2, length((q - vec2(0., .025)) / vec2(.043, .085))), 1. - smoothstep(.75, 1.2, length((q + vec2(0., .082)) / vec2(.033, .042)))));`)
    }
  }
  return code.join('\n')
}

/** The GLSL for a floury floor at height `floor`, or nothing when nothing floury stands on it. */
export function flourFloor(floor: number, pieces: T.Object3D[]) {
  const benches = spots(pieces, k => k in floury)
  if (!benches.length) return ''
  const flour = benches.map(s => {
    const [reach, thick] = floury[s.kind]
    return `flour = max(flour, ${n(thick)} * (1. - smoothstep(.05, ${n(reach)}, ${out(s)} + (broken - .5) * .8)));`
  }).join('\n')
  const near = (kind: string, name: string, reach: number) => spots(pieces, k => k.endsWith(kind))
    .map(s => `${name} = max(${name}, 1. - smoothstep(.08, ${n(reach)}, ${out(s)} + (broken - .5) * .7));`).join('\n')
  return `
  float level = wearAt.y - ${n(floor)};
  if (wearUp.y > .9 && level > -.015 && level < .006) {
    vec2 at = wearAt.xz, q;
    float broken = wFbm(vec3(at * 4.2, 2.)), fine = wNoise(vec3(at * 130., 5.)), speck = wNoise(vec3(at * 260., 8.)), flour = 0., grease = 0., wet = 0., print_ = 0.;
    ${flour}
    ${near('stovepot', 'grease', .95)}
    ${near('stovesteam', 'grease', .95)}
    ${near('sink', 'wet', .85)}
    ${footprints(benches)}
    // Cement: warmer and paler where it is walked, with the float's sweeps and grit showing.
    float walked = smoothstep(.38, .68, wFbm(vec3(at * .9, 9.)));
    float sweep = wFbm(vec3(at.x * 3. + at.y * 9., at.y * 3. - at.x * 2., 1.));
    diffuseColor.rgb *= mix(vec3(1.02, .99, .93), vec3(1.55, 1.48, 1.34), walked) * (.82 + .36 * sweep);
    diffuseColor.rgb *= 1. + .25 * smoothstep(.74, .86, fine) - .3 * (1. - smoothstep(.1, .2, fine));
    // Two squares cut out and filled again with a newer mix.
    for (int i = 0; i < 2; i++) {
      vec2 mid = i == 0 ? vec2(-6.3, .25) : vec2(-3.15, -.15), half_ = i == 0 ? vec2(.42, .27) : vec2(.2, .5);
      vec2 past = abs(at - mid) - half_ + (broken - .5) * .09;
      float edge = max(past.x, past.y);
      diffuseColor.rgb *= mix(1., i == 0 ? 1.28 : .76, 1. - smoothstep(-.004, .004, edge));
      diffuseColor.rgb *= 1. - .5 * (1. - smoothstep(.003, .012, abs(edge)));
    }
    float vein = wFbm(vec3(at * 1.15, 3.)) + .035 * wNoise(vec3(at * 17., 4.));
    float crack = (1. - smoothstep(.001, .006, abs(vein - .52))) * smoothstep(.45, .6, wFbm(vec3(at * .8, 7.)));
    diffuseColor.rgb *= 1. - .65 * crack;
    wearBump += .0014 * broken + .0005 * fine - .0022 * crack;
    wearRough = mix(.92, .5, walked);
    // Trodden grease, then water carried from the sink.
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.42, .34, .24), grease * smoothstep(.3, .6, broken + .25));
    wearRough = mix(wearRough, .24, grease * .9);
    float pool = wet * smoothstep(.46, .54, wFbm(vec3(at * 3.3, 11.)));
    diffuseColor.rgb *= 1. - .45 * pool - .2 * wet;
    wearRough = mix(wearRough, .07, pool);
    wearBump *= 1. - .9 * pool;
    // Flour: a thin bloom, grains, and lumps where it fell.
    float bloom = flour * smoothstep(.25, .75, wFbm(vec3(at * 7.5, 13.)));
    // Grains fade out where they fall under a pixel, or they shimmer.
    float grains = smoothstep(.0, .12, speck - 1. + flour * .34) * (1. - smoothstep(.002, .006, fwidth(at.x) + fwidth(at.y)));
    float lumps = flour * smoothstep(.66, .73, wFbm(vec3(at * 21., 6.)));
    float dust = clamp(bloom * .6 + grains * .5 + lumps * .8, 0., .9) * (1. - pool);
    dust *= 1. - .85 * print_ * smoothstep(.05, .35, flour);
    // Outside the spill the soles leave their own mark behind them.
    dust = max(dust, print_ * .2 * (1. - smoothstep(.05, .35, flour)) * smoothstep(.25, .7, wNoise(vec3(at * 34., 2.))));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.5, .46, .36) * (.85 + .3 * fine), dust);
    wearRough = mix(wearRough, .97, dust);
    wearBump += .0016 * lumps;
  }
`
}
