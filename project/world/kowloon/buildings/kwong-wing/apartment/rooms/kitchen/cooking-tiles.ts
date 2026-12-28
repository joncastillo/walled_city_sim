import * as T from 'three'
import { patina } from '../../../../../../../materials/patina'
import { bays, floorY, kitchen, lot } from '../../../plan'

// The small glazed squares at the U17 water point inform the scale and
// colour range. The kitchen tile patterns are inferred. Project one grid
// across both sides of the sink cut and the gas hose notch.
export function worktop(bay: number, roundedSlab = false) {
  const x = kitchen + .1
  const tint = ['#c5d2c5', '#d5ceb6', '#d8d6bc'][bay]
  const surface = new T.MeshStandardMaterial({ color: tint, roughness: .57 })
  surface.customProgramCacheKey = () => roundedSlab ? 'wing-rounded-slab' : 'wing-worktop'
  surface.onBeforeCompile = shader => {
    shader.uniforms.tileBase = { value: new T.Vector3(x, floorY(1) + .8, bays[bay][0] + .05) }
    shader.uniforms.tileWidth = { value: (lot.east - .12 - x) / 15 }
    shader.uniforms.tileBay = { value: bay }
    shader.uniforms.tileWear = { value: patina }
    const varying = 'varying vec3 bench; varying vec2 tilePanel;\n'
    // Fold the last row over the nose without a grout line on its crown.
    const projection = roundedSlab
      ? 'd.y > .8 || d.z > d.x ? vec2(bench.x,bench.z - bench.y + .009) : vec2(bench.z + .009,bench.y + .09)'
      : 'd.y > .8 ? bench.xz : vec2(d.x > d.z ? bench.z : bench.x,bench.y)'
    shader.vertexShader = varying + 'uniform vec3 tileBase;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        bench = (modelMatrix * vec4(position,1.)).xyz - tileBase;
        vec3 d = abs(mat3(modelMatrix) * normal);
        tilePanel = ${projection};
      `)
    shader.fragmentShader = varying + 'uniform float tileWidth, tileBay; uniform sampler2D tileWear;\n' +
      shader.fragmentShader.replace('#include <map_fragment>', `
        vec2 cell = tilePanel / vec2(tileWidth,.1);
        vec2 edge = .5 - abs(fract(cell) - .5);
        float seam = min(edge.x,edge.y);
        vec2 p = tilePanel + vec2(.37,.58) * tileBay;
        float runoff = texture2D(tileWear, p * vec2(2.6,.39)).r;
        float soil = texture2D(tileWear, p * 1.21).r;
        float speck = texture2D(tileWear, p * 4.1).r;
        float tone = texture2D(tileWear,(floor(cell) + .5) * .17 + tileBay * .24).r;
        float loss = smoothstep(.74,.93,.54 * speck + .46 * soil) * .16;
        float aa = max(.002, fwidth(seam) * .46);
        float glaze = smoothstep(.012 - aa,.017 + aa,seam - loss);
        float bevel = smoothstep(.016 - aa,.046 + aa,seam);
        float joint = 1. - smoothstep(.006,.06,abs(bench.y) + bench.z);
        float grease = 1. - smoothstep(.09,.55,length(vec2(bench.x - .39,bench.y * .8)));
        float spatter = smoothstep(.45,.81,.3 * soil + .55 * speck + .15 * runoff);
        float burn = grease * (1. - smoothstep(.08,.33,bench.z)) * smoothstep(.31,.67,soil);
        float lip = smoothstep(.48,.5,bench.z) * (1. - smoothstep(.0,.018,abs(bench.y)));
        float chip = smoothstep(.62,.85,.54 * soil + .46 * speck) * lip;
        float repair = step(.73,tone);
        vec3 accent = tileBay > .5 ? vec3(.81,.69,.46) : vec3(.52,.69,.64);
        vec3 face = mix(vec3(1.),accent,repair * .68);
        face *= .55 + .31 * tone + .24 * soil + .18 * runoff;
        face *= mix(vec3(1.),vec3(.61,.44,.25),burn * (.33 + .64 * runoff));
        face = mix(face,vec3(.31,.21,.13),chip);
        face *= mix(vec3(1.),vec3(.47,.32,.18),grease * (.11 + .79 * spatter));
        vec3 mortar = vec3(.16,.142,.113) * (.66 + .74 * speck);
        vec3 finish = mix(mortar,face * (.81 + .19 * bevel),glaze);
        diffuseColor.rgb *= finish * (1. - .46 * joint);
      `)
    if (roundedSlab) {
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <roughnessmap_fragment>', slabFinish)
        .replace('#include <normal_fragment_maps>', jointRelief)
    }
  }
  return surface
}

// Water marks collect around the steel inset and in the porous joints.
// The cooker side keeps a duller film, especially along the rear edge.
const slabFinish = `
  #include <roughnessmap_fragment>
  vec2 rimDelta = abs(bench.xz - vec2(1.27,.25)) - vec2(.176,.18);
  float rimDistance = length(max(rimDelta,vec2(0.)));
  float damp = (1. - smoothstep(.0,.048,rimDistance)) * smoothstep(-.008,.0,bench.y);
  damp *= smoothstep(.19,.73,soil * .72 + speck * .28);
  float ceramic = glaze * (1. - chip);
  diffuseColor.rgb *= mix(vec3(1.),vec3(.68,.62,.51),damp * (1. - .68 * ceramic));
  float glossWear = .24 + .13 * soil + .07 * tone + .14 * grease * spatter - .12 * damp;
  roughnessFactor = mix(.88 - .23 * damp,glossWear,ceramic);
  float tileHeight = ceramic * (.00055 + .00065 * bevel) + (speck - .5) * mix(.00024,.00005,ceramic);
`

// Convert the joint depth in metres to a view-space slope. Fade the
// relief once a pixel covers most of a joint.
const jointRelief = `
  #include <normal_fragment_maps>
  vec3 dxBench = dFdx(-vViewPosition);
  vec3 dyBench = dFdy(-vViewPosition);
  vec3 across = cross(dyBench,normal);
  vec3 along = cross(normal,dxBench);
  float areaBench = dot(dxBench,across);
  vec3 slope = dFdx(tileHeight) * across + dFdy(tileHeight) * along;
  float detail = 1. - smoothstep(.001,.005,max(length(dxBench),length(dyBench)));
  normal = normalize(normal - detail * sign(areaBench) * slope / max(abs(areaBench),1.e-10));
`
