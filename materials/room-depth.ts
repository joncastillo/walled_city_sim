import type * as T from 'three'

// A room seen through a window, with real depth from one flat pane: each sight line is followed into a box behind
// the pane, `depth` metres deep. The pane's picture is the far wall; the side walls, floor and ceiling darken
// towards it, so they slide past one another as a walker moves. Nothing is built behind the wall it lies on.
// Needs UVs from 0 to 1 across the pane, facing the viewer. Safe on merged geometry, as the axes are read from
// the screen. The include lines stay in place, so that later shader patches still find them.
const march = `
  vec3 rdP = -vViewPosition;
  vec3 rdX = dFdx(rdP), rdY = dFdy(rdP);
  vec2 rdS = dFdx(vMapUv), rdT = dFdy(vMapUv);
  float rdDet = rdS.x * rdT.y - rdT.x * rdS.y;
  vec3 rdU = (rdX * rdT.y - rdY * rdS.y) / rdDet, rdV = (rdY * rdS.x - rdX * rdT.x) / rdDet;
  vec3 rdEye = normalize(rdP);
  vec3 rdDir = vec3(dot(rdEye, rdU) / dot(rdU, rdU), dot(rdEye, rdV) / dot(rdV, rdV), max(1e-4, abs(dot(rdEye, normalize(cross(rdU, rdV))))));
  vec3 rdFrom = vec3(clamp(vMapUv, 0., 1.), 0.);
  vec3 rdReach = (vec3(step(0., rdDir.xy), 1.) * vec3(1., 1., RD_DEPTH) - rdFrom) / (sign(rdDir + 1e-7) * max(abs(rdDir), 1e-5));
  float rdT0 = min(min(rdReach.x, rdReach.y), rdReach.z);
  vec3 rdHit = rdFrom + rdDir * rdT0;
  float rdDeep = clamp(rdHit.z / RD_DEPTH, 0., 1.);
  vec2 rdUv = rdHit.xy;
  float rdShade = 1.;
  if (rdReach.z > min(rdReach.x, rdReach.y)) {
    // A side of the room: a stretched strip of the far wall's edge gives it the same paint.
    bool rdSide = rdReach.x < rdReach.y;
    rdUv = rdSide ? vec2(.02 + rdDeep * .1, rdHit.y) : vec2(rdHit.x, .02 + rdDeep * .1);
    rdShade = (rdSide ? .62 : rdDir.y < 0. ? .48 : .34) * (.55 + .45 * rdDeep);
  }
`

export function roomDepth(material: T.MeshStandardMaterial, depth: number) {
  material.onBeforeCompile = shader => {
    const moved = (name: string, uv: string) => `#define ${uv} rdUv\n#include <${name}>\n#undef ${uv}`
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <map_fragment>', march.replaceAll('RD_DEPTH', depth.toFixed(3)) + moved('map_fragment', 'vMapUv') + '\ndiffuseColor.rgb *= rdShade;')
      .replace('#include <emissivemap_fragment>', moved('emissivemap_fragment', 'vEmissiveMapUv') + '\ntotalEmissiveRadiance *= rdShade;')
  }
  material.customProgramCacheKey = () => 'room-depth-' + depth.toFixed(3)
  return material
}
