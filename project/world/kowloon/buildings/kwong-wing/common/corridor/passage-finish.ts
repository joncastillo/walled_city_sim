import { bathFloor } from '../../apartment/bath-floor'
import { washerFloor } from '../../apartment/washer-floor'
import * as T from 'three'
import { wallFinish } from '../../../../../../materials/wall-finish'
import { slope } from '../../footprint'
import { rearWall, corridor, doorZ, floorY, lot, stair, top } from '../../plan'
import { entranceLight, stairRender } from '../stairs/stair-render'
import { paving } from './floor-tiles'

// The wall at the blind end stays damp longest beside the low supply.
// Let the same ragged tide line strip the oil paint and dull its sheen.
const northWear = `
    bool northFace = level == 0. && abs(hallWorld.z - hallLimits.w) < .0001 && abs(hallNormal.z) > .99;
    if (northFace) {
      float x = hallWorld.x - rearX;
      float corner = min(x, hallLimits.y - hallWorld.x);
      float foot = 1. - smoothstep(.0, .046, min(h, corner));
      float spread = 1. - smoothstep(.07, .62, x + .13 * (wash - .5));
      float tide = h - .074 - .185 * spread - .105 * (run - .5) - .028 * (grit - .5);
      leak = max(leak, 1. - smoothstep(-.047, .063, tide));
      erosion += .105 * leak + .035 * foot + .065 * (grit - .5);
      float salts = (1. - smoothstep(.003, .024, abs(tide))) * smoothstep(.4, .76, stipple);
      diffuseColor.rgb *= 1. + .52 * salts - .64 * foot;
    }`

// Only the passage side of 1/F. Measure from the nearest casing even
// where its worn edge extends into the next bay (kit.wallZ and doorTrim).
const partitionWear = `
    if (level == 0. && abs(hallWorld.x - hallLimits.y) < .0001) {
      float pitch = ${(doorZ(1) - doorZ(0)).toFixed(6)};
      float offsetZ = hallWorld.z - (${doorZ(0).toFixed(6)});
      float opening = abs(offsetZ - pitch * clamp(floor(offsetZ / pitch + .5), 0., 2.));
      float frame = min(max(opening - .47, h - 2.05), max(opening - .49, abs(h - 2.086) - .036));
      float recess = 1. - smoothstep(.001, .024, frame);
      float foot = 1. - smoothstep(.002, .052, h);
      float grain = grit - .5;
      float rubbed = (1. - smoothstep(.012, .19, frame + .043 * grain + .09 * (wash - .5))) *
        (1. - smoothstep(.035, .32, abs(h - 1.02) + .12 * (run - .5)));
      float dampLine = h - .085 - .14 * (wash - .5) - .11 * (run - .5) - .034 * grain;
      float wet = 1. - smoothstep(-.025, .054, dampLine);
      // Scuffs cut across the top of the oil paint where hands brush the jamb.
      float band = 1. - smoothstep(.001, .015, abs(h - 1.043 + .012 * (wash - .5) + .006 * grain));
      float drag = smoothstep(.52, .84, scratch + .24 * grain) * rubbed;
      float loss = .47 * wash + .20 * run + .33 * stipple + .135 * grain + .15 * drag + .09 * band +
        .18 * wet + .14 * rubbed + .22 * (1. - smoothstep(.0, .026, frame));
      float broken = smoothstep(.69, .73, loss);
      float lip = smoothstep(.642, .68, loss) * (1. - broken);
      // Thin remnants of the pale coat between the enamel and bare render.
      vec3 render = diffuse * vec3(.46,.39,.30) * (.65 + .58 * grit + .36 * stipple);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * vec3(.87,.79,.61), .64 * lip);
      diffuseColor.rgb = mix(diffuseColor.rgb, render, broken);
      diffuseColor.rgb *= (1. - .48 * recess) * (1. - .42 * foot - .18 * wet) * (1. - .19 * rubbed - .26 * drag);
      float enamel = oil * intact * (1. - broken) * (1. - wet);
      partitionRoughness = mix(.92, .54 + .12 * grain - .12 * rubbed, enamel);
      paintHeight = .00035 * enamel + .00036 * lip - .001 * broken - .0008 * recess;
    }`

// Convert the paint thickness in metres to a slope on the west-facing wall.
// Take derivatives outside the mask so the edges have valid neighbours.
const partitionSurface = `
  vec2 reliefSlope = vec2(dFdx(paintHeight), dFdy(paintHeight));
  if (partitionRoughness >= 0.) {
    roughnessFactor = mix(roughnessFactor, partitionRoughness, .82);
    float area = px.z * py.y - py.z * px.y;
    if (abs(area) > 1.e-10) {
      vec2 slope = (reliefSlope.x * vec2(py.y, -py.z) + reliefSlope.y * vec2(-px.y, px.z)) / area;
      normal = normalize(normal - mat3(viewMatrix) * vec3(0., clamp(slope.yx, -.65, .65)));
    }
  }`

// Old paint survives above the damp line. Vary the chipped edge at each
// jamb without restarting the pattern on the short pieces over the doors.
const paint = (shell: boolean) => `
  ${shell ? '' : 'float paintHeight = 0.; float partitionRoughness = -1.;'}
  float rearX = ${rearWall(0)} + ${slope} * hallWorld.z;
  float height = ${(floorY(2) - floorY(1)).toFixed(3)};
  float level = floor((hallWorld.y - hallLimits.z + .001) / height);
  float h = hallWorld.y - hallLimits.z - level * height;
  if (hallWorld.x >= rearX - .001 && hallWorld.z >= hallLimits.w - .001 &&
      hallWorld.z < ${stair.inner} && hallWorld.x <= hallLimits.y + .001 && level >= 0. && wall > .8) {
    // Each floor has its own maintenance history. The three door bays share
    // the original coat, but an occasional family has repainted their jamb.
    float household = floor((hallWorld.z - hallLimits.w) / ${(doorZ(1) - doorZ(0)).toFixed(6)});
    float doorCentre = ${doorZ(0).toFixed(6)} + household * ${(doorZ(1) - doorZ(0)).toFixed(6)};
    float jamb = abs(hallWorld.z - doorCentre);
    float renew = fract(level*.618 + .41);
    float family = fract(level*.293 + household*.417 + .23);
    float depth = fract(level*.317 + .16);
    vec2 p = vec2(hallWorld.z + hallWorld.x, h) + vec2(.394,.713)*level;
    float stipple = texture2D(wear, p * 1.83).r;
    float wash = texture2D(wear, p * vec2(.13,.26)).r;
    float run = texture2D(wear, p * vec2(.86,.065)).r;
    float leak = 1. - smoothstep(.03,.24+.38*depth,h+.28*(run-.5));
    float oil = 1. - smoothstep(1.04,1.046,h+.012*(wash-.5)+.19*(depth-.16));
    if (level == 2. || level == 6.) oil = 0.;
    float riser = (1.-smoothstep(.08,.45,jamb+.12*(wash-.5))) * step(hallWorld.x,rearX+.08);
    float erosion = .48*wash+.22*stipple+.30*run+.13*leak+.09*riser;
    ${shell ? northWear : ''}
    float cut = .56+.19*renew;
    float intact = 1. - smoothstep(cut,cut+.027,erosion);
    float touch = 1. - smoothstep(.03,.26,abs(jamb-.44));
    float scuff = smoothstep(.42,.78,run) * (1. - smoothstep(.02,.25,abs(h-1.11))) * touch;
    vec3 lower = mix(vec3(.32,.46,.39),vec3(.28,.39,.44),smoothstep(.45,.75,renew));
    if (level == 4. || level == 7.) lower = vec3(.51,.394,.26);
    vec3 coat = mix(vec3(.984,.932,.836),lower,oil);
    float doorPaint = step(.79,family) * step(hallLimits.y-.03,hallWorld.x) *
      (1.-smoothstep(.79,.802,jamb+.016*(wash-.5))) * (1.-smoothstep(2.18,2.19,h+.01*stipple));
    vec3 repaint = mix(vec3(.89,.59,.49),vec3(.52,.72,.66),step(.89,family));
    coat = mix(coat,repaint*(1.-.21*oil),doorPaint);
    intact = mix(intact,1.,doorPaint*.89);
    vec3 mortar = vec3(.49,.437,.362) * (.54 + .8 * stipple);
    vec3 relief = mix(mortar,coat,intact) * (1. - .36 * (1. - abs(intact * 2. - 1.)));
    float cover = .58 + .27*renew + .1*doorPaint;
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuse*relief*(.79+.24*wash+.16*stipple),cover);
    ${shell ? 'if (northFace) northGloss = oil * intact * (1. - leak);' : ''}
    float mould = (leak+.53*riser)*smoothstep(.46,.79,.53*stipple+.47*run);
    diffuseColor.rgb *= 1.-.32*scuff-.19*leak-.16*riser;
    diffuseColor.rgb *= mix(vec3(1.),vec3(.23,.32,.22),min(.88,mould*(1.-.65*renew)));
    ${shell ? '' : partitionWear}
  }
  ${stairRender}`

// The same structural panels face both the lane and the flats. Only the
// exposed side gets the weathered grey coat. Stop at the old roof slab.
const shellPaint = `
  float northGloss = -1.;
  vec3 hallNormal = normalize(cross(dFdx(hallWorld), dFdy(hallWorld)));
  bool outside = hallWorld.y < ${(floorY(top - 1) - .2).toFixed(3)} && (
    hallWorld.x > ${lot.east + .001} || hallWorld.x < ${rearWall(0) - .001} + ${slope} * hallWorld.z ||
    hallWorld.z < ${lot.north - .001} || hallWorld.z > ${lot.south + .001});
  if (outside) {
    float runoff = smoothstep(.42, .78, .68 * streaks + .32 * shelter);
    diffuseColor.rgb *= mix(vec3(.55,.47,.36), vec3(.32,.30,.22), runoff);
  } else {
    ${paint(true)}
  }`

// Keep shadow detail while rolling off the high indoor lightmap gain on
// sunlit plaster. The roof additions and the room lighting stay untouched.
const shellLight = `
  #if defined(USE_LIGHTMAP) && defined(RE_IndirectDiffuse)
    if (outside) {
      reflectedLight.indirectDiffuse /= 1. + .34 * max(irradiance.r, max(irradiance.g, irradiance.b));
    }
  #endif`

export function passageFinish(kind: 'floor' | 'partition' | 'shell') {
  const floor = kind === 'floor'
  const shell = kind === 'shell'
  const surface = floor ? wallFinish('tile', 26, '#918d80', .72) :
    shell ? wallFinish('plaster', 41, '#a7a294', 1.1, undefined,
      new T.Vector4(lot.west, -16.4, -13.1, -9.26)) : wallFinish('plaster', 58, '#b9b3a0', .7)
  const prepare = surface.onBeforeCompile
  surface.customProgramCacheKey = () => 'kwong-wing-passage-' + kind
  surface.onBeforeCompile = (shader, renderer) => {
    prepare(shader, renderer)
    shader.uniforms.hallLimits = {value: new T.Vector4(lot.west, corridor - .05, floorY(1), lot.north)}
    shader.vertexShader = 'varying vec3 hallWorld;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n hallWorld = (modelMatrix * vec4(position,1.)).xyz;')
    // The flats still use the scan. Its joints do not line up with the corridor mosaic.
    if (floor) shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      if (onMosaic) {
        normal = normalize(mat3(viewMatrix) * mosaicNormal);
        roughnessFactor = mosaicRoughness;
      }`)
    if (kind === 'partition') shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>',
      '#include <normal_fragment_maps>\n' + partitionSurface)
    if (!floor) shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>',
      '#include <lights_fragment_end>\n' + entranceLight + (shell ? shellLight : ''))
    if (floor) shader.fragmentShader = shader.fragmentShader.replace('#include <metalnessmap_fragment>',
      bathFloor + washerFloor + '#include <metalnessmap_fragment>')
    if (shell) shader.fragmentShader = shader.fragmentShader.replace('#include <metalnessmap_fragment>',
      `if (outside) roughnessFactor = max(roughnessFactor, .91);
       if (northGloss >= 0.) roughnessFactor = mix(roughnessFactor, .95 - .38 * northGloss, .72);
       #include <metalnessmap_fragment>`)
    shader.fragmentShader = 'varying vec3 hallWorld; uniform vec4 hallLimits;\n' +
      shader.fragmentShader.replace('#include <color_fragment>', (floor ? paving : shell ? shellPaint : paint(false)) + '\n#include <color_fragment>')
  }
  return surface
}
