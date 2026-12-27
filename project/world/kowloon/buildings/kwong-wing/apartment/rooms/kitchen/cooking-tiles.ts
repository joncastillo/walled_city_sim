import * as T from 'three'
import { patina } from '../../../../../../../materials/patina'
import { bays, floorY, kitchen, lot } from '../../../plan'

// The small glazed squares at the U17 water point inform the scale and
// colour range. The kitchen tile patterns are inferred. Project one grid
// across both sides of the sink cut and the gas hose notch.
export function worktop(bay: number) {
  const x = kitchen + .1
  const tint = ['#c5d2c5', '#d5ceb6', '#d8d6bc'][bay]
  const surface = new T.MeshStandardMaterial({ color: tint, roughness: .57 })
  surface.customProgramCacheKey = () => 'wing-worktop'
  surface.onBeforeCompile = shader => {
    shader.uniforms.tileBase = { value: new T.Vector3(x, floorY(1) + .8, bays[bay][0] + .05) }
    shader.uniforms.tileWidth = { value: (lot.east - .12 - x) / 15 }
    shader.uniforms.tileBay = { value: bay }
    shader.uniforms.tileWear = { value: patina }
    const varying = 'varying vec3 bench; varying vec2 tilePanel;\n'
    shader.vertexShader = varying + 'uniform vec3 tileBase;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        bench = (modelMatrix * vec4(position,1.)).xyz - tileBase;
        vec3 d = abs(mat3(modelMatrix) * normal);
        tilePanel = d.y > .8 ? bench.xz : vec2(d.x > d.z ? bench.z : bench.x,bench.y);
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
  }
  return surface
}
