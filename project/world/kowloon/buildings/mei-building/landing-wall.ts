// The north wall of a stair landing: an oil-painted dado that follows the flight up, what twenty years have done to
// it, a cement skirting, the water risers in the corner and a lighting junction box. No photograph shows this wall,
// so all of it is inferred, after the painted band of the building's ground floor.
import * as T from 'three'
import { weathered } from '../../../../components/architecture/b1-parts/weather'
import { aged } from '../../../../materials/oxidation'
import { wallFinish } from '../../../../materials/wall-finish'
import { random, rod, wire } from '../../../../../engine/objects'
import { floorY, inner, stair } from './plan'

// Where the fittings stand, as x in the building, and heights above the landing floor. The paint shader reads the
// same numbers, so the dirt and shade behind each part stay with it.
const risers = [
  { x: inner.east - .055, radius: .021, colour: '#77796f' },
  { x: inner.east - .112, radius: .013, colour: '#6d5a48' },
  { x: inner.east - .155, radius: .016, colour: '#686f74' },
]
const junction = { x: stair.entry + .3, y: 1.72, wide: .105, high: .135 }
const clips = [.32, 1.22, 2.12]

const n3 = (v: number) => v.toFixed(3)

// Runs on the wall's own finish, so the floor's baked light falls on the paint as it did on the plaster.
function paintwork(floor: number, ceiling: number) {
  const rise = (ceiling + .2 - floor) / 16
  return `
  if (wearUp.z > .5 && abs(wearAt.z - (${n3(inner.north)})) < .006 && wearAt.x > ${n3(stair.turn)} && wearAt.y < ${n3(ceiling)}) {
    float x = wearAt.x, y = wearAt.y - ${n3(floor)};
    // West of the landing the band climbs with the steps.
    float v = y - clamp((${n3(stair.entry)} - x) / ${n3(stair.tread)}, 0., 8.) * ${rise.toFixed(4)};
    vec3 p = vec3(x, v, 0.);
    float broad = wFbm(p * 2.1 + 3.), mid = wFbm(p * 11.), fineN = wNoise(p * 130.);
    float px = max(length(fwidth(p.xy)), .0006);

    // The band: green oil paint, brushed upright, its top ruled by hand with a darker line.
    float top = 1.055 + .006 * (wNoise(vec3(x * 9., 0., 0.)) - .5) + .002 * (fineN - .5);
    float band = 1. - smoothstep(top - px, top + px, v);
    float line = band * smoothstep(top - .028 - px, top - .028 + px, v);
    float brush = wNoise(vec3(x * 210., v * 7., 1.)) * .6 + wNoise(vec3(x * 70., v * 3., 2.)) * .4;
    vec3 oil = vec3(.105, .19, .145) * (.82 + .36 * broad) * (.9 + .2 * brush);
    oil = mix(oil, vec3(.035, .065, .05), line * (.85 + .15 * mid));

    // Where it has flaked: along the foot, at the corner by the pipes, on the arris over the stair and under the line.
    float foot = 1. - smoothstep(.08, .55, v);
    float corner = 1. - smoothstep(.02, .26, ${n3(inner.east)} - x);
    float turnAt = 1. - smoothstep(.02, .2, abs(x - (${n3(stair.entry)})));
    float flake = wFbm(p * 7.5 + 21.) + .2 * (wNoise(p * 41.) - .5) + .05 * (fineN - .5)
      + .13 * foot + .08 * corner + .06 * turnAt * smoothstep(.5, 1., v);
    float gone = smoothstep(.655 - px * 2., .655 + px * 2., flake);
    float under = smoothstep(.625 - px * 2., .625 + px * 2., flake) * (1. - gone);
    float coat = band * (1. - gone);

    vec3 bare = diffuseColor.rgb;
    // The old cream coat shows round each break before the plaster does.
    vec3 paint = mix(oil, vec3(.42, .36, .23) * (.8 + .3 * mid), under);
    diffuseColor.rgb = mix(bare * mix(1., .82, band), paint, coat);

    // Damp pushing through the paint from the foot: darkened, then a crust of white salt at its ragged edge.
    float tide = .2 + .34 * wFbm(p * 2.6 + 8.) + .04 * wNoise(p * 24.);
    float wet = 1. - smoothstep(tide - .025, tide + .025, v);
    diffuseColor.rgb *= mix(vec3(1.), vec3(.6, .56, .47), wet * .7);
    float salt = (1. - smoothstep(.004, .03, abs(v - tide))) * smoothstep(.42, .7, wFbm(p * 31.));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.5, .48, .42), salt * .7);

    // Shoulders and hands round the turn leave a greasy cloud; loads carried up the stair score long pale lines.
    float hands = (1. - smoothstep(.05, .42, abs(v - 1.02))) * smoothstep(.36, .66, wFbm(p * 5. + 13.))
      * (.45 + .55 * (1. - smoothstep(.05, .55, abs(x - (${n3(stair.entry)})))));
    diffuseColor.rgb *= mix(vec3(1.), vec3(.55, .47, .36), hands * .7);
    float scrape = 0.;
    for (int k = 0; k < 5; k++) {
      float fk = float(k);
      float at = .47 + fk * .071 + (x - (${n3(stair.entry)})) * (.09 - .045 * fk) + .012 * wNoise(vec3(x * 8., fk, 0.));
      float run = smoothstep(.5, .68, wNoise(vec3(x * 4.5 + fk * 7., fk * 3., 0.)));
      scrape = max(scrape, (1. - smoothstep(.0008, .0008 + px * 1.5, abs(v - at))) * run * smoothstep(.3, .6, wNoise(p * 190.)));
    }
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.34, .33, .26), scrape * coat * .8);

    // Above the band: two bills long since torn off, leaving their paste and a few scraps of paper.
    vec2 torn = (vec2(wNoise(p * 38.), wNoise(p * 38. + 9.)) - .5) * .035;
    float paste = 0., scrap = 0.;
    for (int k = 0; k < 2; k++) {
      vec2 c = k == 0 ? vec2(${n3(stair.entry + .64)}, 1.45) : vec2(${n3(stair.entry + .86)}, 1.34);
      float tilt = k == 0 ? .045 : -.07;
      vec2 d = vec2(x, y) - c;
      d = mat2(cos(tilt), -sin(tilt), sin(tilt), cos(tilt)) * d + torn * .5;
      vec2 half_ = k == 0 ? vec2(.085, .125) : vec2(.07, .095);
      vec2 o = abs(d) - half_;
      float inside = 1. - smoothstep(-px, px, max(o.x, o.y));
      float rim = inside * smoothstep(-.022, -.004, max(o.x, o.y));
      paste = max(paste, rim);
      scrap = max(scrap, inside * smoothstep(.6, .62, wFbm(p * 17. + float(k) * 5.) + rim * .08));
    }
    diffuseColor.rgb *= mix(vec3(1.), vec3(.72, .58, .36), paste * .75);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.52, .45, .3) * (.75 + .35 * mid), scrap);

    // Soot and nicotine gather toward the ceiling, and a leak from the floor above runs down beside the pipes.
    float high = smoothstep(1.45, 2.5, y + .25 * (broad - .5));
    diffuseColor.rgb *= mix(vec3(1.), vec3(.6, .5, .34), high * .8);
    float ceil_ = ${n3(ceiling - floor)};
    float leakX = ${n3(inner.east - .2)} + .035 * (wNoise(vec3(y * 7., 2., 0.)) - .5);
    float reach = smoothstep(.75, 1.7, y);
    float leak = (1. - smoothstep(.015, .09 + .05 * mid, abs(x - leakX))) * reach;
    float edge = (1. - smoothstep(.004, .016, abs(abs(x - leakX) - .065 - .03 * mid))) * reach;
    diffuseColor.rgb *= mix(vec3(1.), vec3(.66, .5, .3), leak * .65);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12, .065, .025), edge * .5 * smoothstep(.3, .6, wNoise(p * 29.)));

    // A settlement crack from the ceiling, wandering down toward the flight.
    float crackX = ${n3(stair.entry + .78)} - (ceil_ - y) * .34 + .05 * (wFbm(vec3(y * 6., 1., 0.)) - .5) + .008 * (wNoise(vec3(y * 60., 4., 0.)) - .5);
    float crack = (1. - smoothstep(.0004, .0004 + px * 1.3, abs(x - crackX))) * smoothstep(1.52, 1.95, y);
    diffuseColor.rgb *= 1. - .7 * crack;

    // Rust weeping from each pipe clip, and the shade and dirt caught behind the pipes and the box.
    float behind = 0., weep = 0.;
    ${risers.map(r => `behind = max(behind, 1. - smoothstep(${n3(r.radius * .6)}, ${n3(r.radius + .035)}, abs(x - (${n3(r.x + .008)}))));
    ${clips.map(c => `weep = max(weep, (1. - smoothstep(.004, .022, abs(x - (${n3(r.x)}) - .006 * (mid - .5)))) * smoothstep(${n3(c - .28)}, ${n3(c)}, y) * (1. - step(${n3(c)}, y)));`).join('\n    ')}`).join('\n    ')}
    diffuseColor.rgb *= 1. - .42 * behind;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.19, .065, .018), weep * smoothstep(.25, .65, wNoise(p * vec3(160., 22., 1.))) * .8);
    vec2 box_ = abs(vec2(x - (${n3(junction.x - .012)}), y - ${n3(junction.y - .018)})) - vec2(${n3(junction.wide / 2)}, ${n3(junction.high / 2)});
    diffuseColor.rgb *= 1. - .45 * (1. - smoothstep(-.012, .035, max(box_.x, box_.y)));

    // Mop water and grit along the foot, and the dark of the two corners.
    float splash = (1. - smoothstep(.1, .27, v)) * smoothstep(.5, .68, wFbm(p * 26. + 2.) + .2 * (1. - smoothstep(.1, .2, v)));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.055, .044, .03), splash * .75);
    diffuseColor.rgb *= mix(.55, 1., smoothstep(0., .07, v - .105 * step(${n3(stair.entry)}, x) + .02 * mid));
    diffuseColor.rgb *= mix(.66, 1., smoothstep(0., .09, ${n3(inner.east)} - x));

    // Paint stands proud of the plaster and keeps its brush ridges; hands have dulled it in places.
    // The coat fills most of the blown plaster's relief beneath it.
    wearBump *= 1. - .7 * coat;
    wearBump += .0007 * coat + .0003 * band * under + .00012 * coat * brush + .0005 * scrap - .0009 * crack;
    wearRough = mix(.93, mix(.4, .72, max(hands, max(wet, smoothstep(.4, .7, broad)))), coat * (1. - salt));
  }
`
}

// A cement skirting run on by trowel, its top edge broken away here and there.
function skirting(floor: number, seed: number) {
  const r = random(seed), shape = new T.Shape(), from = stair.entry + .012, to = inner.east
  shape.moveTo(from, 0)
  shape.lineTo(to, 0)
  const steps = 46
  for (let i = 0; i <= steps; i++) {
    const broken = i % 17 === 6 || i % 23 === 11
    shape.lineTo(to - (to - from) * i / steps, broken ? .06 + r() * .025 : .102 + r() * .009)
  }
  const geometry = new T.ExtrudeGeometry(shape, { depth: .009, bevelEnabled: true, bevelThickness: .004, bevelSize: .003, bevelOffset: -.003, bevelSegments: 2 })
  const mesh = new T.Mesh(geometry, wallFinish('cement', 92, '#77736a', .8))
  mesh.position.set(0, floor, inner.north + .003)
  return mesh
}

// Water pipes run up the corner from floor to floor, none the same age, held off the wall on rusty clips.
function pipework(g: T.Group, floor: number, ceiling: number) {
  const iron = aged('#4a4036'), rag = new T.MeshStandardMaterial({ color: '#6f6650', roughness: 1 })
  const z = (radius: number) => inner.north + radius + .016
  for (const [i, { x, radius, colour }] of risers.entries()) {
    const at = z(radius), pipe = aged(colour)
    // The thinnest leaves the run at head height and passes up through the ceiling further west.
    const bend = i === 2 ? floor + 2.18 : ceiling
    rod(g, [x, floor, at], [x, bend, at], radius, pipe, 14)
    if (i === 2) {
      rod(g, [x, bend, at], [x - .2, bend, at], radius, pipe, 14)
      rod(g, [x - .2, bend, at], [x - .2, ceiling, at], radius, pipe, 14)
      for (const [px, py] of [[x, bend], [x - .2, bend]]) {
        const elbow = new T.Mesh(new T.SphereGeometry(radius * 1.32, 14, 10), iron)
        elbow.position.set(px, py, at)
        g.add(elbow)
      }
    }
    for (const h of clips) {
      rod(g, [x, floor + h - .009, at], [x, floor + h + .009, at], radius + .004, iron, 14)
      for (const s of [-1, 1]) rod(g, [x + s * (radius + .007), floor + h, inner.north], [x + s * (radius + .007), floor + h, at], .0035, iron, 6)
    }
    // Screwed sockets where lengths join, and collars where each pipe breaks through the slabs.
    rod(g, [x, floor + .66 + i * .31, at], [x, floor + .715 + i * .31, at], radius + .0055, iron, 8)
    rod(g, [x, floor, at], [x, floor + .014, at], radius + .012, '#8a867a', 14)
  }
  // A leak on the middle pipe bound up with rag and wire.
  const { x, radius } = risers[1], at = z(radius)
  for (let k = 0; k < 6; k++) rod(g, [x, floor + 1.48 + k * .017, at], [x, floor + 1.5 + k * .017, at], radius + .006 + (k % 3) * .0015, rag, 10)
  for (const y of [1.49, 1.565]) rod(g, [x, floor + y, at], [x, floor + y + .004, at], radius + .0095, iron, 10)
}

// The round-cornered bakelite box the landing's wiring is joined in, its conduit down from the ceiling.
function wiring(g: T.Group, floor: number, ceiling: number) {
  const bakelite = new T.MeshStandardMaterial({ color: '#2b1a12', roughness: .38 })
  const tin = aged('#7a7c74'), brass = new T.MeshStandardMaterial({ color: '#8a6c38', roughness: .45, metalness: .75 })
  const { x, wide, high } = junction, y = floor + junction.y, z = inner.north
  const rounded = (w: number, h: number, depth: number, finish: T.Material, out: number) => {
    const s = new T.Shape(), r = .014, a = w / 2, b = h / 2
    s.moveTo(-a + r, -b)
    s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r)
    s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b)
    s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r)
    s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b)
    const mesh = new T.Mesh(new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: .003, bevelSize: .003, bevelOffset: -.003, bevelSegments: 2 }), finish)
    mesh.position.set(x, y, z + out)
    g.add(mesh)
  }
  rounded(wide, high, .03, bakelite, .003)
  // The lid sits a little askew, one screw gone.
  rounded(wide - .018, high - .018, .007, bakelite, .037)
  g.children[g.children.length - 1].rotation.z = .025
  rod(g, [x, y + high / 2 - .025, z + .046], [x, y + high / 2 - .025, z + .05], .0055, brass, 10)
  rod(g, [x, y - high / 2 + .025, z + .044], [x, y - high / 2 + .025, z + .046], .0035, '#0d0b09', 8)
  rod(g, [x, y + high / 2, z + .018], [x, ceiling, z + .018], .0095, tin, 10)
  for (const h of [y + high / 2 + .012, y + .42, ceiling - .09]) {
    rod(g, [x, h - .006, z + .018], [x, h + .006, z + .018], .0125, tin, 10)
    rod(g, [x - .022, h, z + .006], [x + .022, h, z + .006], .004, tin, 6)
  }
  // A cable tapped off underneath, slack between its staples, climbing away to the east over the pipes.
  wire(g, [[x + .02, y - high / 2, z + .022], [x + .035, y - .15, z + .012], [x + .12, y - .17, z + .008],
    [x + .34, y + .12, z + .007], [x + .55, y + .48, z + .008], [inner.east - .2, ceiling - .09, z + .066], [inner.east - .02, ceiling - .06, z + .066]], .0045, '#1c1a17')
}

// Dresses the north wall of the landing on floor n. 'building' holds the wall already built there.
export function landingNorthWall(building: T.Group, n: number) {
  const floor = floorY(n), ceiling = floorY(n + 1) - .2
  const bounds = new T.Box3(), glsl = paintwork(floor, ceiling)
  for (const o of building.children) {
    if (!(o instanceof T.Mesh) || Array.isArray(o.material)) continue
    bounds.setFromObject(o)
    if (Math.abs(bounds.max.z - inner.north) < .001 && bounds.max.x > stair.entry && bounds.min.y < floor + 1 && bounds.max.y > floor + 1)
      o.material = weathered(o.material, 'landing-north' + n, glsl)
  }
  const g = new T.Group()
  g.add(skirting(floor, 400 + n))
  pipework(g, floor, ceiling)
  wiring(g, floor, ceiling)
  g.userData.doc = 'home-walls'
  g.userData.storey = n
  // Added after the floor was baked, so lit live.
  g.traverse(o => { o.userData.excludeFromBake = true })
  building.add(g)
}
