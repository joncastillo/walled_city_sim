import { contactWear } from './contact-wear'
import { patina } from './patina'
import * as T from 'three'
import { scan } from './scans'
import { paintedMap } from './painted'

const types = {
  exterior: { asset: 'cracked_concrete_wall', width: 3.73, tint: '#aca590', gain: 1.32 },
  cement: { asset: 'concrete_floor_worn_001', width: 2.8, tint: '#a39f96', gain: 1.4 },
  paint: { asset: 'plastered_wall', width: 2, tint: '#dfc68f', gain: 1 },
  ceramic: { asset: 'plastered_wall', width: 2, tint: '#e7ded5', gain: 1 },
  folded: { asset: 'painted_metal_shutter', width: 2, tint: '#8b968f', gain: 2.3 },
  plaster: { asset: 'peeling_painted_wall', width: 1.8, tint: '#c8bcaa', gain: 2.6 },
  tile: { asset: 'dirty_tiles', width: 2.26, tint: '#92aaa2', gain: 29 },
  shutter: { asset: 'painted_metal_shutter', width: 2, tint: '#8b968f', gain: 2.3 },
  // Painted from photographs: plain stair render, and a hall with a chipped oil paint band.
  stairs: { asset: 'stairplaster', width: 2.3, tint: '#cfc6b4', gain: 1.1 },
  hall: { asset: 'oldhall', width: 2.1, tint: '#d8cfb6', gain: 1.5 },
  // Bare added storeys, painted from the photograph of the north-west tenement.
  bare: { asset: 'barecement', width: 2.6, tint: '#bdb9b0', gain: 1.1 },
} as const

function surfaceMaps(kind: keyof typeof types) {
  if (kind !== 'stairs' && kind !== 'hall' && kind !== 'bare') return scan(types[kind].asset)
  const name = types[kind].asset
  return { map: paintedMap(name, 'color'), normalMap: paintedMap(name, 'normal'), roughnessMap: paintedMap(name, 'rough') }
}

// Pockmarks, lifted paint and the scan's own relief, worked into the colour: a baked light map takes no notice of
// normal maps, so relief has to be in the surface colour to be seen. Opt in with withRelief.
const reliefGlsl = `
#ifdef RELIEF
float reliefHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float reliefNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(reliefHash(i), reliefHash(i + vec2(1, 0)), f.x), mix(reliefHash(i + vec2(0, 1)), reliefHash(i + 1.), f.x), f.y);
}
// Height over the face, in pit depths: round pockmarks in one cell of three, and coats of paint lifted in ragged plates.
float reliefHeight(vec2 p) {
  vec2 ragged = (vec2(reliefNoise(p * 90.), reliefNoise(p * 90. + 7.)) - .5) * .016 + (vec2(reliefNoise(p * 260.), reliefNoise(p * 260. + 3.)) - .5) * .006;
  p += ragged;
  float pit = 0.;
  for (int k = 0; k < 2; k++) {
    vec2 q = p / (k == 0 ? .09 : .037), cell = floor(q);
    float pick = reliefHash(cell + float(k) * 19.);
    if (pick > .74) {
      vec2 at = vec2(.3) + .4 * vec2(reliefHash(cell + 3.1), reliefHash(cell + 8.7));
      float radius = .06 + .2 * pow(reliefHash(cell + 5.3), 2.);
      pit = max(pit, (.45 + .55 * reliefHash(cell + 1.7)) * (1. - smoothstep(radius * .35, radius, length(q - cell - at))));
    }
  }
  float coat = reliefNoise(p * 7.) * .65 + reliefNoise(p * 23.) * .25 + reliefNoise(p * 71.) * .1;
  // Damage comes in patches: bare stretches between clusters of pits.
  pit *= smoothstep(.34, .62, reliefNoise(p * 2.6 + 11.));
  return smoothstep(.6, .66, coat) * .45 - pit + .12 * reliefNoise(p * 160.);
}
#endif
`

// Not material.defines: three.js resets them when the light bake clones a finish, but the shader hook is carried over.
export function withRelief<M extends T.Material>(material: M) {
  const prepare = material.onBeforeCompile, program = material.customProgramCacheKey()
  material.customProgramCacheKey = () => program + '-relief'
  material.onBeforeCompile = (shader, renderer) => {
    prepare.call(material, shader, renderer)
    shader.fragmentShader = '#define RELIEF\n' + shader.fragmentShader
  }
  return material
}

export function wallFinish(kind: keyof typeof types, seed: number, tint?: string, exposure = .72, contact = new T.Vector4(0, 0, 0, 0),
  pipes = new T.Vector4(0, 0, 0, 0)) {
  const spec = types[kind]
  const mode = { exterior: .12, cement: .25, folded: -1, shutter: 0, paint: .5, plaster: 1, tile: 2, ceramic: 3, stairs: .3, hall: .34, bare: .31 }[kind]
  const relief = kind === 'ceramic' ? .08 : kind === 'paint' ? .4 : .87
  const surface = new T.MeshStandardMaterial({
    ...surfaceMaps(kind),
    roughness: kind === 'ceramic' ? .36 : kind === 'tile' ? 0.65 : kind === 'stairs' || kind === 'hall' || kind === 'bare' ? 1 : 0.91,
    normalScale: new T.Vector2(relief, relief),
    color: tint || spec.tint,
  })
  if (kind === 'cement') surface.userData.chunkCement = { width: spec.width, phase: seed % 11 / 11, gain: spec.gain }
  surface.onBeforeCompile = shader => {
    shader.uniforms.coverage = { value: new T.Vector4(spec.width, seed % 11 / 11, spec.gain, mode) }
    shader.vertexShader = 'uniform vec4 coverage; varying vec3 wallPosition; varying vec2 panelUV;\n' +
      shader.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
        wallPosition = position;
        panelUV = uv;
        vec3 n = abs(normal);
        vec2 panel = n.y > .8 ? vec2(position.x, -position.z * sign(normal.y)) :
          vec2(n.x > n.z ? -position.z * sign(normal.x) : position.x * sign(normal.z), position.y);
        if (coverage.w < 0.) panel = vec2(position.z, position.y);
        vMapUv = panel / coverage.x + vec2(coverage.y, .0);
        // Share coordinates across adjoining pieces even before static batching.
        // Vary the scale and offset on parallel walls, including the opposite face.
        if (coverage.w == 1. || coverage.w == .5 || coverage.w == .12) {
          wallPosition = (modelMatrix * vec4(position, 1.)).xyz;
          vec3 dir = normalize(mat3(modelMatrix) * normal);
          if (abs(dir.y) < .2) {
            float phase = fract(dot(wallPosition, dir) * .372 + coverage.y + dot(dir, vec3(.27,.0,.14)));
            vec2 face = vec2(dot(wallPosition, vec3(dir.z, 0., -dir.x)), wallPosition.y);
            vMapUv = face / (coverage.x * mix(.8, 1.69, phase)) + vec2(phase, phase * .63);
          }
        }
        vNormalMapUv = vMapUv;
        vRoughnessMapUv = vMapUv;
      `)
    // Stairs and halls borrow a colour picture for variation, not for gloss. Kinds share one program, so test in the shader.
    shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', `float roughnessFactor = roughness;
      if (coverage.w < .28 || coverage.w > .4) roughnessFactor *= texture2D(roughnessMap, vRoughnessMapUv).g;`)
    shader.uniforms.pipeLine = { value: pipes }
    shader.uniforms.contact = { value: contact }
    shader.uniforms.exposure = { value: exposure }
    shader.uniforms.wear = { value: patina }
    shader.fragmentShader = 'uniform vec4 pipeLine; uniform vec4 contact; uniform float exposure; uniform sampler2D wear; uniform vec4 coverage; varying vec3 wallPosition; varying vec2 panelUV;\n' + reliefGlsl +
      shader.fragmentShader.replace('#include <map_fragment>', `
        vec3 pigment = texture2D(map, vMapUv).rgb;
        float value = dot(pigment, vec3(.31,.57,.12));
        float base = max(0., wallPosition.y);
        float variation = texture2D(roughnessMap, vMapUv * .39 + .24).g;
        float wall = 1. - abs(normalize(cross(dFdx(wallPosition), dFdy(wallPosition))).y);
        float damp = wall * (1. - smoothstep(.02, .18 + variation * .6, base));
        vec3 finish = vec3(value * coverage.z) * (.72 + variation * .38);
        if (coverage.w > .1 && coverage.w < .15) {
          vec2 p = vMapUv;
          float run = texture2D(map, p * vec2(2.3,.19)).g;
          float blotch = texture2D(map, p.yx * .36 + .23).r;
          float moisture = smoothstep(.12,.5,.72 - run*.62 - blotch*.51);
          finish = mix(pigment,finish,.88) * mix(vec3(1.17),vec3(.49,.52,.43),moisture*exposure);
        }
        if (coverage.w > 2.5) {
          vec2 cell = (vMapUv - vec2(coverage.y, 0.)) * coverage.x / .15;
          vec2 seam = abs(fract(cell + .5) - .5);
          vec2 aa = max(fwidth(cell) * .5, vec2(.003));
          vec2 face = smoothstep(.011 - aa, .019 + aa, seam);
          float glaze = face.x * face.y;
          float tone = texture2D(wear, (floor(cell) + .5) * .061).r;
          finish = vec3(mix(.17, .82 + .17 * tone + .12 * value, glaze));
        } else if (coverage.w == .25) {
          float scuff = texture2D(wear, vMapUv * 2.9 + .17).r;
          finish *= .78 + .55 * scuff;
        } else if (coverage.w > .28 && coverage.w < .4) {
          // Upper storeys repeat every 2.72 m from the first floor.
          float above = wallPosition.y < 2.7 ? base : mod(wallPosition.y - 2.88, 2.72);
          float stain = texture2D(wear, vMapUv * vec2(.41, .23) + .37).r;
          finish = pigment * coverage.z * (.8 + .34 * stain);
          if (coverage.w > .32) {
            float chip = smoothstep(.2, .34, value + (stain - .5) * .22);
            float band = wall * (1. - smoothstep(1.1, 1.107, above + .006 * variation));
            finish = mix(finish, vec3(.2, .34, .27) * (.75 + .6 * value), band * chip);
            finish *= mix(1., .5, wall * band * (1. - smoothstep(.0, .45, above)));
            finish *= mix(vec3(1.), vec3(.74, .62, .43), smoothstep(1.5, 2.4, above + stain * .5));
            float hands = wall * (1. - smoothstep(.0, .34, abs(above - 1.28))) * smoothstep(.42, .66, stain);
            finish *= 1. - .3 * hands;
          }
        } else if (coverage.w == .5) {
          finish = vec3(.69 + .64 * value + .16 * variation);
        } else if (coverage.w > 1.5) {
          // The grout is less red than the clay, even where their brightness matches.
          float grout = smoothstep(.29, .415, pigment.g / max(.003, pigment.r));
          finish *= mix(vec3(1.), vec3(.18,.16,.13), grout);
        } else if (coverage.w > .5) {
          float flake = 1. - smoothstep(.03, .115, pigment.r - pigment.g);
          float stripe = 1. - smoothstep(1.045, 1.05, base + .012 * variation);
          finish *= mix(vec3(1.), vec3(.32,.56,.49), stripe * (1. - flake));
          finish *= mix(1., .56, flake * min(1., exposure));
        }
        float age = texture2D(wear, vMapUv * .84).r;
        float shelter = texture2D(wear, vMapUv * vec2(.34,.19) + coverage.y).r;
        float streaks = texture2D(wear, vMapUv * vec2(2.35,.22)).r;
        float load = exposure * (.45 + shelter * .7) + .32 * damp * min(1., exposure);
        float grime = smoothstep(.54, .91, age + (streaks - .5) * .36 + damp * .18);
        grime = clamp(grime * load, 0., 1.);
        if ((coverage.w == 1. || coverage.w == .5 || coverage.w == .12) && wall > .8) {
          // Broad islands of sound paint amongst exposed coats and dark damp edges.
          float above = base < 2.88 ? base : mod(base - 2.88, 2.72);
          float patchMask = texture2D(wear, vMapUv * .164 + vec2(.51,.33)).r;
          float rub = smoothstep(.33, .66, patchMask + .13 * (shelter - .5));
          vec3 clean = vec3(.66 + .34 * value + .13 * variation);
          finish = mix(clean, finish, .22 + .78 * rub);
          grime *= .14 + .86 * rub;
          float rim = 1. - smoothstep(.04, .66, above + .24 * (shelter - .5));
          if (pipeLine.x != 0.) {
            vec3 dz = abs(wallPosition.z - pipeLine.yzw);
            float dist = length(vec2(wallPosition.x - pipeLine.x, min(dz.x, min(dz.y, dz.z))));
            rim = max(rim, 1. - smoothstep(.08, .57, dist + (age - .5) * .19));
          }
          float island = .58 * patchMask + .29 * age + .13 * streaks + .095 * rim;
          float peeled = smoothstep(.664, .692, island) * min(1., exposure);
          vec3 render = mix(vec3(.42,.375,.305), vec3(.75,.72,.65), variation);
          finish = mix(finish, render, peeled);
          #ifdef RELIEF
          // The coat has thickness: its broken edge throws a shadow where it overhangs and catches light where it does not.
          vec2 lip = vec2(.0016, .0042);
          float edges[2];
          for (int k = 0; k < 2; k++) {
            vec2 at = vMapUv + (k == 0 ? lip : -lip);
            float other = .58 * texture2D(wear, at * .164 + vec2(.51,.33)).r + .29 * texture2D(wear, at * .84).r
              + .13 * texture2D(wear, at * vec2(2.35,.22)).r + .095 * rim;
            edges[k] = smoothstep(.664, .692, other) * min(1., exposure);
          }
          finish *= 1. - .48 * (edges[1] - edges[0]);
          #else
          finish *= 1. - .34 * (smoothstep(.645, .665, island) - smoothstep(.665,.683,island));
          #endif
          float mold = rim * smoothstep(.37, .72, .47 * age + .36 * streaks + .17 * shelter);
          finish *= mix(vec3(1.), vec3(.18,.27,.16), mold * min(exposure, 1.));
        }
        #ifdef RELIEF
        {
          vec3 flat_ = cross(dFdx(wallPosition), dFdy(wallPosition));
          vec3 g = normalize(flat_);
          vec2 face = abs(g.y) > .7 ? wallPosition.xz : vec2(abs(g.x) > abs(g.z) ? wallPosition.z : wallPosition.x, wallPosition.y);
          // Lit from above and a little aside: a lip that rises upward shades what is under it.
          float here = reliefHeight(face), up = reliefHeight(face + vec2(.0025, .0055));
          float fade = 1. - smoothstep(.006, .016, length(fwidth(face)));
          finish *= 1. - fade * clamp((up - here) * .55, -.3, .5);
          finish *= 1. - .2 * clamp(-here, 0., 1.);
          // The flakes and cracks in the picture itself get a lip and a shadow, so the damage seen has thickness.
          const vec3 lum = vec3(.3, .59, .11);
          vec2 step_ = vec2(.0014, .0032);
          float over = dot(texture2D(map, vMapUv + step_).rgb, lum), under = dot(texture2D(map, vMapUv - step_).rgb, lum);
          finish *= clamp(1. + 1.1 * (under - over) / (dot(texture2D(map, vMapUv).rgb, lum) + .06), .55, 1.45);
          #ifdef USE_NORMALMAP
          vec3 scanned = texture2D(normalMap, vNormalMapUv).xyz * 2. - 1.;
          finish *= clamp(1. + .55 * dot(scanned.xy, vec2(.35, .85)), .6, 1.35);
          #endif
        }
        #endif
        finish *= mix(vec3(1.12), vec3(.16,.14,.095), grime);
        ${contactWear}
        diffuseColor.rgb *= finish * (1. - .48 * damp * min(load, 1.));
      `)
  }
  return surface
}
