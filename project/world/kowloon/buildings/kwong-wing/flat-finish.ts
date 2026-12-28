import * as T from 'three'
import { wallFinish } from '../../../../materials/wall-finish'
import { bays, floorY, lot, top } from './plan'

// Study 6 shows a family repaint in shell pink, stopping short of the ceiling.
// Most households keep the landlord's warm limewash and darker oil paint.
export const firstFlatPaint = { wash: '#dca397', enamel: '#7c8a77', ceilingBand: .27 }
const repaints: Record<string, [wash: string, enamel: string, ceilingBand: number]> = {
  '1A': [firstFlatPaint.wash, firstFlatPaint.enamel, firstFlatPaint.ceilingBand],
  '1C': ['#a9c2ac', '#537267', .16],
  '3B': ['#b8c7cb', '#566e7e', .21],
  '4C': ['#d1bd91', '#94735e', .11],
  '5B': ['#93b5a6', '#476968', .32],
  '7A': ['#d7b8a6', '#976961', .25],
  '9B': ['#dfc592', '#997c4f', .18],
  '10C': ['#b4c1ad', '#617668', .12],
}

const count = (top - 2) * bays.length
const limits = new T.Vector4(lot.north, bays[0][1] - lot.north, floorY(1), floorY(2) - floorY(1))

// The two faces of a single wall belong to different homes. Look up the
// paint at each vertex in world space so merged walls keep their own coats.
const lookup = `
  float level = floor((wallPosition.y - flatLimits.z + .05) / flatLimits.w);
  float unit = floor((wallPosition.z - flatLimits.x) / flatLimits.y);
  int home = clamp(int(level * 3. + unit), 0, ${count - 1});
  flatColour = flatPaint[home];
  flatHeight = wallPosition.y - flatLimits.z - level * flatLimits.w;
  vec2 shift = fract(vec2(.37,.61) * float(home));
  vMapUv += shift;
  vNormalMapUv = vMapUv;
  vRoughnessMapUv = vMapUv;
`

const paint = `
  {
    float h = flatHeight + .007 * (age - .5) + .012 * (shelter - .5);
    float width = max(.002, fwidth(h));
    vec3 tint = flatColour.rgb;
    if (flatColour.w > .0 && wall > .8) {
      // Old wash showing at the top, with a narrow ruled line below.
      float trim = coverage.w == .5 ? 1.1 : 2.52 - flatColour.w;
      float line = 1. - smoothstep(.009 - width, .009 + width, abs(trim - h - .036));
      if (coverage.w == 1.) {
        float plain = smoothstep(trim - width, trim + width, h);
        tint = mix(tint, vec3(.49,.445,.342), plain);
      }
      float intact = 1. - smoothstep(.53,.72, .58 * age + .42 * streaks);
      vec3 rule = flatColour.w < .2 ? vec3(.62,.56,.41) : tint * .47;
      tint = mix(tint, rule, line * intact);

      // Flakes expose the earlier paint, particularly around the ledge and feet.
      float knocks = 1. - smoothstep(.0,.22,min(h,abs(h-1.1)));
      float loss = .5 * age + .24 * shelter + .16 * grit + .1 * scratch + .065 * knocks;
      vec3 undercoat = coverage.w == .5 ? vec3(.43,.37,.28) : vec3(.32,.345,.28);
      tint = mix(tint, undercoat, smoothstep(.638,.672,loss) * .83);
    }
    float leak = smoothstep(2.13, 2.55, h + .28 * (streaks - .5));
    tint *= 1. - leak * smoothstep(.37,.68, shelter) * .38;
    diffuseColor.rgb *= tint / diffuse;
  }
`

const surfaces = new Map<string, T.MeshStandardMaterial>()
export function flatFinish(kind: 'paint' | 'plaster', base = '#b9b3a0') {
  const key = kind + base
  const cached = surfaces.get(key)
  if (cached) return cached
  const dado = kind === 'paint'
  const surface = wallFinish(kind, dado ? 62 : 58, base, dado ? .8 : .7)
  const coats = Array.from({ length: count }, (_, i) => {
    const home = repaints[(1 + Math.floor(i / 3)) + 'ABC'[i % 3]]
    const wash = ['#bdb7a4', '#c6baa2', '#bcb9ab', '#bab19d', '#c4bba8'][i % 5]
    const colour = new T.Color(home ? home[dado ? 1 : 0] : dado ? base : wash)
    return new T.Vector4(colour.r, colour.g, colour.b, home?.[2] || 0)
  })
  const prepare = surface.onBeforeCompile
  surface.customProgramCacheKey = () => 'wing-flat-paint'
  surface.onBeforeCompile = (shader, renderer) => {
    prepare(shader, renderer)
    shader.uniforms.flatLimits = { value: limits }
    shader.uniforms.flatPaint = { value: coats }
    const varyings = 'varying vec4 flatColour; varying float flatHeight;\n'
    shader.vertexShader = varyings + `uniform vec4 flatLimits; uniform vec4 flatPaint[${count}];\n` +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + lookup)
    shader.fragmentShader = varyings + shader.fragmentShader.replace('#include <color_fragment>', paint + '\n#include <color_fragment>')
  }
  surfaces.set(key, surface)
  return surface
}
