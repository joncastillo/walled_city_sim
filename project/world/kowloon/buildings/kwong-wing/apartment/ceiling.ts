import * as T from 'three'
import { bays, corridor, kitchen, lot, toiletEnd, toiletSide } from '../plan'

// The floor above owns the whole slab. Keep its single box and baked UVs.
// Use the old wash above 1A's pink repaint as a guide, not a surveyed finish.
export function ceiling1A(concrete: T.MeshStandardMaterial) {
  const slab = concrete.clone()
  const [north, south] = bays[0]
  slab.customProgramCacheKey = () => concrete.customProgramCacheKey() + '-wing-1a-ceiling'
  slab.onBeforeCompile = (shader, renderer) => {
    concrete.onBeforeCompile(shader, renderer)
    shader.uniforms.roomEdges = { value: new T.Vector4(corridor + .05, north + .05, lot.east, south - .05) }
    shader.uniforms.washCorner = { value: new T.Vector2(toiletEnd, toiletSide(0)) }
    shader.uniforms.hobCentre = { value: new T.Vector2(kitchen + .1 + .4, north + .05 + .25) }
    const varying = 'varying vec3 slabPoint;\n'
    shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      slabPoint = vec3((modelMatrix * vec4(position, 1.)).xz, normal.y);
    `)
    shader.fragmentShader = varying + 'uniform vec4 roomEdges; uniform vec2 washCorner, hobCentre;\n' +
      shader.fragmentShader
        .replace('#include <color_fragment>', wash + '\n#include <color_fragment>')
        .replace('#include <normal_fragment_maps>', `
          #include <normal_fragment_maps>
          if (lime > 0.) {
            normal = normalize(mix(normal, nonPerturbedNormal, .62 * lime));
            roughnessFactor = mix(roughnessFactor, .94 - .14 * cookingFilm, lime);
          }
        `)
  }
  return slab
}

// Use the cement scan underneath the wash. The coat fills the finer pits.
// Wear follows the wall heads, including both sides of the washroom return.
const wash = `
  float lime = 0., cookingFilm = 0.;
  vec2 pointXZ = slabPoint.xy;
  vec2 clearances = min(pointXZ - roomEdges.xy, roomEdges.zw - pointXZ);
  float roomEdge = min(clearances.x, clearances.y);
  float broken = .45 * age + .25 * shelter + .18 * variation + .12 * grit;
  float aa = max(.012, fwidth(broken) * .5);
  if (slabPoint.z < -.9 && roomEdge >= 0.) {
    vec2 corner = pointXZ - washCorner;
    vec2 toEnd = vec2(corner.x, max(corner.y, 0.));
    vec2 toSide = vec2(max(corner.x, 0.), corner.y);
    roomEdge = min(roomEdge, max(0., min(length(toEnd), length(toSide)) - .03));
    float wet = step(max(corner.x, corner.y), 0.);
    float joint = 1. - smoothstep(0., .045, roomEdge);
    float fringe = 1. - smoothstep(.01, .16 + .21 * shelter, roomEdge);
    float loss = broken + fringe * (.08 + .09 * wet) + joint * .06;
    float bare = smoothstep(.79 - aa, .79 + aa, loss);
    float lip = 1. - smoothstep(.0, .024 + aa, abs(loss - .79));

    // A diffuse deposit above the burners, thinning out towards the window.
    vec2 plume = (pointXZ - hobCentre) / vec2(.73, .57);
    cookingFilm = exp(-dot(plume, plume)) * (.42 + .76 * broken);
    vec3 coat = vec3(.49, .445, .342) * (.76 + .32 * value + .22 * variation);
    coat *= 1. - vec3(.19, .29, .41) * cookingFilm;
    coat *= 1. - fringe * (.09 + .17 * wet) * broken - .13 * joint;
    lime = 1. - bare;
    diffuseColor.rgb = mix(diffuseColor.rgb, coat, lime) * (1. - .16 * lip);
  }
`
