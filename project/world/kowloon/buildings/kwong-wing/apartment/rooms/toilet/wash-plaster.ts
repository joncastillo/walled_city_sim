import * as T from 'three'
import { patina } from '../../../../../../../materials/patina'
import { scan } from '../../../../../../../materials/scans'
import { lossCentre } from './lifted-wash'
import { bays, corridor, floorY, toiletEnd, toiletSide } from '../../../plan'

// U15: a light coat with sparse losses high up. Most of the exposed render
// follows the wet floor, the flush pipe and the corners. U17 shows green
// staining around a shared water point. Individual paint colours are inferred.
const plaster = `
  vec3 room = washPosition;
  float h = room.y;
  vec2 p = vMapUv;
  float ground = texture2D(map, p).g;
  float wash = texture2D(wear, p * .39).r;
  float patches = texture2D(wear, p * 1.57 + .13).r;
  float runs = texture2D(wear, p * vec2(2.13,.26)).r;
  float grain = texture2D(wear, p * 5.2).r;
  float dampHeight = h + .22 * (wash - .5) + .11 * (runs - .5) + .042 * (grain - .5);
  vec2 edge = min(room.xz,roomSize-room.xz);
  float corner = 1. - smoothstep(.015,.24,max(edge.x,edge.y));
  float inside = step(room.x, roomSize.x + .001) * step(room.z, roomSize.y + .001);

  // Orient the stains to the actual fixtures. The opposite face of the
  // partition gets only rising damp, not drips from the shower indoors.
  float west = 1. - step(.02,room.x);
  float basinSide = step(roomSize.x - .01,room.x) * inside;
  float pipe = west * (1. - smoothstep(.015,.23,abs(room.z - .4)));
  float tap = basinSide * (1. - smoothstep(.03,.19,abs(room.z - .85))) * (1. - smoothstep(.8,1.05,h));
  float shower = basinSide * (1. - smoothstep(.025,.25,abs(room.z - .38))) * (1. - smoothstep(.85,1.96,h));
  float leak = max(pipe,max(shower,tap));
  float reach = (.16 + .42 * washSeed.x + .19 * corner + .26 * leak) * mix(.58,1.,inside);
  float salts = 1. - smoothstep(.02,reach,dampHeight);
  float wetness = .35 + .65 * washSeed.w;
  float wet = (1. - smoothstep(.0, (.22 + .22 * leak) * wetness, dampHeight))
              * wetness * mix(.53,1.,inside);
  float trails = smoothstep(.42,.8,runs) * (.25 * corner + .88 * leak);
  float opening = min(abs(room.x - .22),abs(room.x - .9));
  float jamb = smoothstep(roomSize.y - .012,roomSize.y,room.z) *
               (1. - smoothstep(.0,.12,opening)) * (1. - smoothstep(1.94,2.04,h));
  float hands = jamb * (1. - smoothstep(.03,.39,abs(h - 1.09)));
  vec3 cream = mix(vec3(1.03,.95,.86),vec3(.91,.93,1.04),washSeed.w * .66);
  vec3 lime = vec3(.66,.86,.84);
  vec3 coat = mix(cream,lime,smoothstep(.32,.91,washSeed.y));
  coat *= .53 + .37 * ground + .24 * wash + .1 * patches + .19 * washSeed.x;
  coat *= 1. - .20 * corner - .16 * jamb - hands * runs * .51;
  coat *= mix(vec3(1.),vec3(.61,.58,.42), trails * (.33 + .54 * salts));
  coat *= mix(vec3(1.),vec3(.46,.47,.37), salts * (.45 + .54 * patches));

  // A few large breaks with small satellite chips. A thin pale edge of
  // old limewash survives between the current coat and the darker core.
  float stress = .47 * patches + .18 * grain + .13 * wash + .22 * runs;
  stress += .058 * leak + .145 * salts + .116 * washSeed.z + .064 * jamb + .038 * corner;
  stress -= .035 * h + .038 * (1. - inside);
  stress += .064 * (runs - .5) * leak + .06 * (washSeed.w - .5) * salts;
  #ifdef WASH_RELIEF
    // Loss behind the pan. Keep the upper edge under the curled flakes.
    vec2 offset = (room.xy - lossCentre) / vec2(.082,.114);
    float broken = length(offset) + 1.45 * (patches - .5) + .71 * (grain - .5) + .86 * (runs - .5);
    float split = length((offset - vec2(-.08,.76)) * vec2(1.5,2.4));
    if (room.z < .013) {
      float loss = .71 + .16 * (.83 - broken) + .25 * (stress - .68);
      stress = max(stress, max(loss, .79 - .105 * split + .11 * (grain - .5)));
    }
  #endif
  float peel = smoothstep(.709,.727,stress);
  float lip = smoothstep(.683,.709,stress) - peel;
  vec3 render = vec3(.28,.27,.26) * (.32 + .63 * grain + .46 * wash);
  vec3 finish = mix(coat,render,peel) + lip * vec3(.18,.16,.12);
  float mildew = wet * (.63 + .42 * runs) + .17 * trails;
  finish *= mix(vec3(1.), vec3(.17,.21,.16), min(1.,mildew));
  #ifdef WASH_RELIEF
    float foot = inside * (1. - smoothstep(.002,.034,h + .021 * (grain - .5)));
    float film = max(foot, wet * (.54 + .46 * runs));
    finish *= 1. - .34 * foot;
    // Chalk left along the drying front, interrupted by lost paint.
    float chalk = (1. - smoothstep(.0,.095,abs(salts - .19))) * (1. - peel) * grain;
    finish += vec3(.12,.112,.093) * chalk;
    float relief = .00036 * lip - .0016 * peel + .00045 * peel * (grain - .5) + .0002 * chalk;
  #endif
  diffuseColor.rgb *= finish;
`

// Apply the height gradient in view space, in metres, over the scanned normal.
const reliefNormal = `
  #include <normal_fragment_maps>
  vec3 dx = dFdx(-vViewPosition);
  vec3 dy = dFdy(-vViewPosition);
  vec3 across = cross(dy, nonPerturbedNormal);
  vec3 upWall = cross(nonPerturbedNormal, dx);
  float area = max(abs(dot(dx, across)), 1.e-10);
  vec3 slope = (across * dFdx(relief) + upWall * dFdy(relief)) / area;
  normal = normalize(normal - slope / max(1., length(slope) * 1.4));
`

// World coordinates keep the lintel and jambs continuous after batching.
export function washPlaster(withRelief = false) {
  const surface = new T.MeshStandardMaterial({
    ...scan('plastered_wall'), color: '#c9c4b8', roughness: .94, normalScale: new T.Vector2(.45, .45),
  })
  const north = bays[0][0] + .05, west = corridor + .05
  const origin = new T.Vector3(west, floorY(1), north)
  const pitch = new T.Vector2(floorY(2) - floorY(1), bays[1][0] - bays[0][0])
  const size = new T.Vector2(toiletEnd - .03 - west, toiletSide(0) - .03 - north)
  surface.customProgramCacheKey = () => withRelief ? 'kwong-wing-wash-relief' : 'kwong-wing-wash-plaster'
  surface.onBeforeCompile = shader => {
    shader.uniforms.washOrigin = { value: origin }
    shader.uniforms.washPitch = { value: pitch }
    shader.uniforms.roomSize = { value: size }
    shader.uniforms.wear = { value: patina }
    const fields = 'varying vec3 washPosition; varying vec4 washSeed;\n'
    shader.vertexShader = fields + 'uniform vec3 washOrigin; uniform vec2 washPitch;\n' +
      shader.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
        washPosition = (modelMatrix * vec4(position,1.)).xyz - washOrigin;
        vec2 roomIndex = floor((washPosition.yz + .01) / washPitch);
        washPosition.yz -= roomIndex * washPitch;
        washSeed = fract(vec4(.67,.24,.38,.82) + roomIndex.x * vec4(.437,.681,.732,.365)
                         + roomIndex.y * vec4(.415,.314,.539,.483));
        vec3 dir = normalize(mat3(modelMatrix) * normal);
        vec2 panel = vec2(dot(washPosition, vec3(dir.z,0.,-dir.x)), washPosition.y);
        if (abs(dir.y) > .8) panel = washPosition.xz;
        vMapUv = panel / (1.85 + .67 * washSeed.z) + washSeed.xy;
        vNormalMapUv = vMapUv;
        vRoughnessMapUv = vMapUv;
      `)
    shader.fragmentShader = fields + 'uniform sampler2D wear; uniform vec2 roomSize;\n' +
      shader.fragmentShader.replace('#include <map_fragment>', plaster)
    if (withRelief) {
      shader.uniforms.lossCentre = { value: lossCentre }
      shader.fragmentShader = '#define WASH_RELIEF\n uniform vec2 lossCentre;\n' + shader.fragmentShader
        .replace('#include <normal_fragment_maps>', reliefNormal)
        .replace('#include <roughnessmap_fragment>', `
          #include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor, .96, peel);
          roughnessFactor = mix(roughnessFactor, .38 + .14 * grain, film);
        `)
    }
  }
  return surface
}
