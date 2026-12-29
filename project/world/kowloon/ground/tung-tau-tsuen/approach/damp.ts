import { patchConcrete } from '../../../../../materials/patches'
import { concreteFloor } from '../../../../../materials/concrete'

export function dampConcrete() {
  const floor = concreteFloor()
  floor.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 m = vMapUv * 3.;
        float wear = texture2D(roughnessMap, vMapUv * .37).g;
        float grit = texture2D(roughnessMap, vMapUv * 1.61).g;
        float across = abs(m.x);
        float bed = 1. - smoothstep(.045, .083, across);
        float reach = .25 + .09*sin(2.71*m.y) + .08*cos(3.53*m.y)
          + .62*(wear-.55) + .27*(grit-.53);
        float wet = max(bed, smoothstep(-.15, .12, reach-across));
        diffuseColor.rgb *= mix(1., .52, wet) * mix(1., .46, bed);
      `)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, .27 + .18*grit - .15*bed, wet);
      `)
  }
  return patchConcrete(floor)
}
