import { patchConcrete } from '../../../../../materials/patches'
import { concreteFloor } from '../../../../../materials/concrete'

export function dampConcrete() {
  const floor = concreteFloor()
  floor.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 m = vMapUv * 3.;
        float s = m.y;
        float drain = .91 + .17 * sin(.71*s) + .09 * sin(1.73*s + .2);
        float wear = texture2D(roughnessMap, vMapUv * .37).g;
        float grit = texture2D(roughnessMap, vMapUv * 1.61).g;
        float depth = .44 + .09*sin(2.71*s) + .08*cos(3.53*s)
          - abs(m.x-drain) + .62*(wear-.55) + .27*(grit-.53);
        float wet = smoothstep(-.19, .17, depth);
        diffuseColor.rgb *= mix(1., .49, wet);
      `)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, .19 + .13*grit, wet);
      `)
  }
  return patchConcrete(floor)
}
