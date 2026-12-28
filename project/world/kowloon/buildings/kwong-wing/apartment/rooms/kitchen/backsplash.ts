import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../../../../../engine/objects'
import { patina } from '../../../../../../../materials/patina'

// 1C only. Continue the inferred U17-scale grid from cooking-tiles up the wall.
// Keep the whole assembly inside the old 12 mm depth behind the tap wheel.
export function backsplash(g: T.Group, x: number, y: number, z: number, width: number, sink: number) {
  const pitch = width / 15
  const r = random(137)
  const bed = new T.BoxGeometry(width, .499, .008).toNonIndexed()
  bed.translate(width / 2, .25, .0045)
  const parts = [bed]
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 15; col++) {
      const gap = .0026 + r() * .0006
      const depth = .0025 + r() * .0006
      const tile = new RoundedBoxGeometry(pitch - gap, .1 - gap, depth, 1, .0011)
      const cx = (col + .5) * pitch + (r() - .5) * .0006
      const cy = (row + .5) * .1 + (r() - .5) * .0006
      tile.rotateZ((r() - .5) * .009)
      tile.translate(cx, cy, .0087 + depth / 2)
      parts.push(tile)
    }
  }
  const origin = new T.Vector3(x, y, z)
  const panel = new T.Mesh(mergeGeometries(parts), finish(origin, pitch, sink))
  panel.position.copy(origin)
  panel.name = 'Backsplash'
  g.add(panel)
}

function finish(origin: T.Vector3, pitch: number, sink: number) {
  const surface = new T.MeshStandardMaterial({ color: '#d8d6bc' })
  surface.customProgramCacheKey = () => 'wing-1c-backsplash'
  surface.onBeforeCompile = shader => {
    shader.uniforms.panelOrigin = { value: origin }
    shader.uniforms.columnWidth = { value: pitch }
    shader.uniforms.sinkCenter = { value: sink }
    shader.uniforms.tileWear = { value: patina }
    shader.vertexShader = 'varying vec3 panel; uniform vec3 panelOrigin;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        panel = (modelMatrix * vec4(position, 1.)).xyz - panelOrigin;
      `)
    shader.fragmentShader = `
      varying vec3 panel;
      uniform sampler2D tileWear;
      uniform float columnWidth, sinkCenter;
    ` + shader.fragmentShader.replace('#include <map_fragment>', `
      vec2 p = panel.xy;
      vec2 cell = floor(p / vec2(columnWidth, .1));
      float tone = texture2D(tileWear, (cell + .5) * .17 + .48).r;
      float cloud = texture2D(tileWear, p * 1.21).r;
      float grain = texture2D(tileWear, p * 5.7).r;
      float runs = texture2D(tileWear, p * vec2(3.8,.41)).r;
      float foot = 1. - smoothstep(.0,.036,p.y);
      float hob = 1. - smoothstep(.05,.5,length((p - vec2(.4,.02)) * vec2(1.,.86)));
      float oil = hob * (.14 + .42 * cloud + .44 * smoothstep(.55,.83,grain));
      float basin = 1. - smoothstep(.04,.34,length(vec2(p.x - sinkCenter,p.y)));
      float scale = basin * smoothstep(.44,.76,.64 * runs + .36 * grain);
      vec3 glaze = vec3(.87 + .19 * tone + .08 * cloud);
      glaze *= mix(vec3(1.),vec3(.71,.49,.25),oil);
      glaze = mix(glaze,vec3(1.14,1.13,1.08),scale * .48);
      vec3 grout = vec3(.33,.295,.24) * (.58 + .63 * grain + .21 * runs);
      grout *= 1. - .49 * oil - .32 * basin * runs;
      float enamel = smoothstep(.0088,.0106,panel.z);
      diffuseColor.rgb *= mix(grout,glaze,enamel) * (1. - foot * (.15 + .32 * runs));
    `).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = mix(.93,.24 + .14 * grain + .21 * oil + .29 * scale,enamel);
    `)
  }
  return surface
}
