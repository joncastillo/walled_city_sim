import * as T from 'three'
import { passageFinish } from './common/corridor/passage-finish'
import { firstFlatPaint } from './flat-finish'
import { bays, floorY, lot, streetWindow } from './plan'

// Cut back the outside lower edge of the lintel. Leave the full bearing
// above the grille and keep the box UVs for the plaster's edge wear.
export function wornHead(mesh: T.Mesh, depth: number, height: number, width: number) {
  const shape = new T.BoxGeometry(depth, height, width, 2, 1, 32)
  const { position, normal, uv } = shape.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = position.getZ(i)
    const chip = Math.exp(-(((z + .41) / .058) ** 2)) + .64 * Math.exp(-(((z - .24) / .035) ** 2))
    const cut = .005 + .002 * Math.sin(43 * z) + .009 * chip
    if (x === 0) {
      position.setX(i, depth / 2 - cut)
      uv.setX(i, normal.getZ(i) < 0 ? cut / depth : 1 - cut / depth)
    }
    if (x > 0 && position.getY(i) < 0) position.setY(i, -height / 2 + cut * .82)
  }
  mesh.geometry = shape.toNonIndexed()
  mesh.geometry.computeVertexNormals()
  mesh.userData.wingLintel = true
}

const { mid, width, sill, head } = streetWindow(1, 0)
const floor = floorY(1)
const trim = floorY(2) - .2 - floor - firstFlatPaint.ceilingBand

// The fascia and south pier continue into other flats. Work in metres
// across all five panels so the paint and sill stains cross their joins.
const paint = `
  float enamel = 0.;
  if (hallWorld.z < ${bays[0][1]} && hallWorld.z > ${lot.north} && wall > .8) {
    float h = hallWorld.y - ${floor};
    float jamb = abs(hallWorld.z - (${mid})) - ${width / 2};
    float below = ${sill} - hallWorld.y;
    float opening = length(max(vec2(jamb, max(below, hallWorld.y - ${head})), vec2(0.)));
    float grain = .46 * age + .32 * streaks + .22 * grit;
    if (!outside) {
      float line = h + .007 * (age - .5) + .012 * (shelter - .5);
      float oil = 1. - smoothstep(1.097, 1.103, line);
      float rule = mix(${trim}, 1.1, oil) - .036;
      vec3 coat = mix(homeWash, homeOil, oil);
      coat = mix(coat, vec3(.49,.445,.342), smoothstep(${trim - .003}, ${trim + .003}, line));
      coat *= 1. - .53 * (1. - smoothstep(.006,.012,abs(line - rule))) * (1. - smoothstep(.53,.72,grain));
      float foot = 1. - smoothstep(.0,.21,h + .09 * (streaks - .5));
      float rub = 1. - smoothstep(.0,.085,opening);
      float bare = smoothstep(.65,.69,grain + .11 * foot + .14 * rub);
      enamel = oil * (1. - bare);
      coat = mix(coat,vec3(.36,.32,.24),bare);
      diffuseColor.rgb *= coat / diffuse * (1. - .26 * foot - .19 * rub);
    } else {
      float endRun = abs(jamb - .06 + .035 * (age - .5));
      float trail = (1. - smoothstep(.003,.083,endRun)) * smoothstep(.0,.07,below)
        * (1. - smoothstep(.08,.55,below + .26 * (streaks - .5)));
      float reveal = 1. - smoothstep(.0,.092,opening);
      diffuseColor.rgb *= 1. - (.53 * trail + .31 * reveal) * smoothstep(.32,.71,grain);
    }
  }
`

export function streetCoat() {
  const surface = passageFinish('shell')
  const prepare = surface.onBeforeCompile
  surface.customProgramCacheKey = () => 'wing-1a-street'
  surface.onBeforeCompile = (shader, renderer) => {
    prepare(shader, renderer)
    shader.uniforms.homeWash = { value: new T.Color(firstFlatPaint.wash) }
    shader.uniforms.homeOil = { value: new T.Color(firstFlatPaint.enamel) }
    shader.fragmentShader = 'uniform vec3 homeWash, homeOil;\n' + shader.fragmentShader
      .replace('#include <color_fragment>', paint + '\n#include <color_fragment>')
      .replace('#include <metalnessmap_fragment>',
        'roughnessFactor = mix(roughnessFactor, .41 + .22 * grit, enamel);\n#include <metalnessmap_fragment>')
  }
  return surface
}
