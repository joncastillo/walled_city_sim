import * as T from 'three'
import { wallFinish } from '../../../../materials/wall-finish'
import { corridor, floorY, lot } from './plan'

// U19 shows small square mosaics, dark joints and patches of lost glaze.
// The walking lane and the flat interiors share one baked slab.
const paving = `
  if (hallWorld.x < hallLimits.y && abs(hallWorld.y - hallLimits.z) < .002) {
    vec2 cell = (hallWorld.xz - hallLimits.xw) / .046;
    vec2 span = fwidth(cell);
    vec2 edge = abs(fract(cell + .5) - .5);
    vec2 mask = smoothstep(.024 - .5 * span, .035 + .5 * span, edge);
    float nearView = 1. - smoothstep(.32, 1.12, max(span.x, span.y));
    float glaze = mix(.88, mask.x * mask.y, nearView);
    float tone = texture2D(wear, (floor(cell) + .5) / 37.).r;
    float repair = texture2D(wear, hallWorld.xz * .28).r;
    float fine = texture2D(wear, hallWorld.xz * 1.67).r;
    float missing = smoothstep(.75, .84, .54 * repair + .46 * tone);
    float margin = min(hallWorld.x - hallLimits.x, hallLimits.y - hallWorld.x);
    float border = 1. - smoothstep(.068,.24, margin + .09 * (repair - .5));
    vec3 tile = mix(vec3(.34,.30,.25),vec3(.86,.79,.63),tone);
    tile = mix(tile, vec3(.24,.25,.2),missing);
    vec3 stone = mix(vec3(.115,.105,.077),tile,glaze);
    diffuseColor.rgb = diffuse * stone * (.74 + .31 * fine + .27 * repair) * (1. - .45 * border);
  }`

// Old paint survives above the damp line. Vary the chipped edge at each
// jamb without restarting the pattern on the short pieces over the doors.
const paint = `
  float h = hallWorld.y - hallLimits.z;
  if (hallWorld.x >= hallLimits.x - .001 && hallWorld.z >= hallLimits.w && hallWorld.x <= hallLimits.y + .001 && h >= 0. && wall > .8) {
    vec2 p = vec2(hallWorld.z + hallWorld.x, h);
    float stipple = texture2D(wear, p * 1.7).r;
    float wash = texture2D(wear, p * vec2(.16,.31)).r;
    float run = texture2D(wear, p * vec2(.86,.065)).r;
    float leak = 1. - smoothstep(.03, .36, h + .17 * (run - .5));
    float oil = 1. - smoothstep(1.04, 1.047, h + .011 * (wash - .5) + .003 * stipple);
    float erosion = .49 * wash + .21 * stipple + .30 * run + .16 * leak;
    float intact = 1. - smoothstep(.61, .645, erosion);
    float scuff = smoothstep(.52,.78,run) * (1. - smoothstep(.02,.27,abs(h-1.19)));
    vec3 pigmentLayer = mix(vec3(.40,.51,.43),vec3(.24,.37,.33),wash);
    vec3 coat = mix(vec3(.97,.91,.79),pigmentLayer, oil);
    vec3 mortar = vec3(.46,.405,.336) * (.54 + .8 * stipple);
    vec3 relief = mix(mortar, coat, intact) * (1. - .41 * (1. - abs(intact * 2. - 1.)));
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * relief, .62);
    diffuseColor.rgb *= 1. - .23 * scuff - leak * (.27 + .3 * wash);
  }`

export function passageFinish(kind: 'floor' | 'partition' | 'shell') {
  const floor = kind === 'floor'
  const surface = floor ? wallFinish('tile', 26, '#918d80', .72) :
    kind === 'shell' ? wallFinish('plaster', 41, '#a7a294', 1.1, undefined,
      new T.Vector4(lot.west, -16.4, -13.1, -9.26)) : wallFinish('plaster', 58, '#b9b3a0', .7)
  const prepare = surface.onBeforeCompile
  surface.customProgramCacheKey = () => 'kwong-wing-passage-' + kind
  surface.onBeforeCompile = (shader, renderer) => {
    prepare(shader, renderer)
    shader.uniforms.hallLimits = {value: new T.Vector4(lot.west, corridor - .05, floorY(1), lot.north)}
    shader.vertexShader = 'varying vec3 hallWorld;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n hallWorld = (modelMatrix * vec4(position,1.)).xyz;')
    shader.fragmentShader = 'varying vec3 hallWorld; uniform vec4 hallLimits;\n' +
      shader.fragmentShader.replace('#include <color_fragment>', (floor ? paving : paint) + '\n#include <color_fragment>')
  }
  return surface
}
