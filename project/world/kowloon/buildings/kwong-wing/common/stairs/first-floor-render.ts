import { wallFinish } from '../../../../../../materials/wall-finish'
import { floorY, stair } from '../../plan'

const rise = (floorY(2) - floorY(1)) / 16
const cheek = stair.inner + .05

// Follow the pale render and dark foot described in the P38 notes.
// The depth of wear and the rubbed patches are inferred. Unfold the two
// walls around the turn so the damp marks carry across the inside corner.
const plaster = `
  vec3 point = stairPoint - vec3(${stair.landing}, ${floorY(1)}, ${cheek.toFixed(3)});
  float lengthUp = ${(stair.turn - stair.landing).toFixed(3)};
  float corner = ${(stair.end - stair.landing).toFixed(3)};
  bool side = abs(point.z) < .001 && point.x <= corner;
  bool endWall = abs(point.x - corner) < .001 && point.z >= 0.;
  if (wall > .8 && (side || endWall)) {
    float course = clamp(point.x / ${stair.tread}, 0., 8.);
    float treadTop = ceil(course) * ${rise.toFixed(4)};
    float foot = point.y - treadTop;
    // Distance to the next upright as well as the tread. This rounds
    // the dirt in the inside angle without extending it above the riser.
    float ahead = (ceil(course) - course) * ${stair.tread};
    float toe = length(vec2(ahead, max(0., foot - ${rise.toFixed(4)})));
    float joint = point.x < lengthUp - ${stair.tread} ? min(foot, toe) : foot;
    float pitch = point.y - course * ${rise.toFixed(4)};
    vec2 face = vec2(point.x + point.z, point.y);
    float wash = texture2D(wear, face * vec2(.32,.18)).r;
    float run = texture2D(wear, face * vec2(1.23,.13)).r;
    float grain = texture2D(wear, face * 3.8).r;
    float tide = joint + .054*(run-.5) + .018*(grain-.5) + .009*(grit-.5);
    float above = smoothstep(-.26,-.03,pitch);
    float skirt = above * (1. - smoothstep(.085,.093,tide));
    float wet = above * (1. - smoothstep(.04,.45,tide + .19*(wash-.5)));
    float rub = (1. - smoothstep(.02,.22,abs(pitch-.99+.15*(wash-.5)))) * smoothstep(.31,.74,streaks);
    float loss = .42*wash + .29*run + .18*grain + .11*grit + .15*wet;
    float exposed = smoothstep(.70,.745,loss);
    vec3 lime = vec3(.57,.524,.443) * (.71 + .38*wash + .15*grain);
    lime = mix(lime, vec3(.28,.254,.216)*(.64+.65*grit), exposed);
    lime *= 1. - .24*wet - .14*rub - .15*exposed*(1.-exposed)*4.;
    lime *= mix(vec3(1.),vec3(.32,.325,.31) + .21*grain,skirt*(1.-.68*exposed));
    lime *= 1. - .46*above*(1. - smoothstep(.0,.034,joint));
    lime *= .76 + .24*smoothstep(.0,.105,abs(corner - point.x - point.z));
    diffuseColor.rgb = mix(lime, diffuseColor.rgb, .24);
    normal = normalize(mix(nonPerturbedNormal, normal, .46 + .35*exposed - .11*rub));
    roughnessFactor = mix(.89 - .18*rub - .14*skirt, .98, exposed);
  }`

// Only the 1F flight and half-landing use this coat. Keep the original
// finish on the backs of the partitions and preserve the lightmap UVs.
export function firstFloorRender() {
  const material = wallFinish('stairs', 38, '#e4dac7', .84)
  const prepare = material.onBeforeCompile
  material.customProgramCacheKey = () => 'kwong-wing-first-floor-render'
  material.onBeforeCompile = (shader, renderer) => {
    prepare(shader, renderer)
    const varying = 'varying vec3 stairPoint;\n'
    shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n stairPoint = (modelMatrix * vec4(position, 1.)).xyz;')
    shader.fragmentShader = varying + shader.fragmentShader.replace('#include <normal_fragment_maps>',
      '#include <normal_fragment_maps>\n' + plaster)
  }
  return material
}
