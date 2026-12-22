import type * as T from 'three'
import { floorY, inner, lot, top } from './plan'

// The floor bakes see the open sky. In the lane the opposite tenement
// screens most of it. Greg Girard's Alley View #3 (1990, study-1) guides
// the contrast at the doors. The amount of shade on this lot is inferred.
export function laneFinish(material: T.MeshStandardMaterial) {
  const prepare = material.onBeforeCompile
  material.customProgramCacheKey = () => 'mei-lane-render'
  material.onBeforeCompile = (shader, renderer) => {
    prepare(shader, renderer)
    shader.vertexShader = 'varying vec3 facade;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n facade = (modelMatrix * vec4(position,1.)).xyz;')
    shader.fragmentShader = 'varying vec3 facade;\n' + shader.fragmentShader.replace('#include <color_fragment>', `
      // Only the outer skin and the reveals. Leave the room side of the same wall alone.
      float depth = min(min(${lot.east} - facade.x, facade.x - (${lot.west})),
                        min(${lot.south} - facade.z, facade.z - (${lot.north})));
      if (depth < ${(lot.east - inner.east - .002).toFixed(3)}) {
        float y = max(0., facade.y);
        float sky = smoothstep(1.8, ${floorY(top).toFixed(2)}, y);
        float level = max(0., floor((y - ${floorY(1)}) / ${(floorY(2)-floorY(1)).toFixed(2)}) + 1.);
        float seam = y < ${floorY(1)} ? y : mod(y - ${floorY(1)}, ${(floorY(2)-floorY(1)).toFixed(2)});
        vec2 p = vec2(facade.z + facade.x, y);
        float wash = texture2D(wear, p * vec2(.18,.095) + .29).r;
        float runs = texture2D(wear, p * vec2(1.15,.053) + .13).r;
        float crust = texture2D(wear, p * 2.34 + .17).r;
        float leak = smoothstep(.42,.74,.56*runs+.29*wash+.15*crust);
        float foot = 1.-smoothstep(.01,.6,seam+.34*(wash-.5));
        float stains = clamp(.62*leak + .36*foot + .33*(.6-wash),0.,.88);
        vec3 render = mix(vec3(.88,.84,.75), vec3(.31,.38,.32), stains);
        render *= (.73 + .48*crust) * (.9 + .19*fract(level*.618+.31));
        // Soot collects beneath the pipe rack. Paint wears through at street level.
        float rack = 1.-smoothstep(.1,1.2,abs(y-2.94));
        float plinth = 1.-smoothstep(.01,.44,y+.1*(crust-.5));
        render *= 1.-.46*rack-.39*plinth;
        vec3 shade = mix(vec3(.118,.136,.15),vec3(.76,.78,.8),sky);
        #ifndef USE_LIGHTMAP
          shade = mix(vec3(.48,.5,.52),vec3(.9),sky);
        #endif
        diffuseColor.rgb *= mix(render * shade, vec3(1.), smoothstep(.02,.15,depth));
      }
      #include <color_fragment>`)
  }
  return material
}
