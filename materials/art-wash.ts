// Lays a painted picture over a finished surface by world position, so parts need no new UVs.
// A wash keeps the surface's own colour: the picture is divided by its mean, so only its stains, runs and
// cracks show. With `paint` the picture's own colour replaces that share of the surface's.
import * as T from 'three'
import { artMap } from './painted'

export type Wash = {
  name: string,
  /** Metres covered by one picture, across and up (or along, on floors). */
  tile: number | [number, number],
  /** Linear mean colour of the picture. */
  mean: [number, number, number],
  amount: number,
  paint?: number,
  /** Takes only light and dark from the picture, for one whose hues would fight the surface's. */
  grey?: boolean,
  /** World position of the picture's lower left corner. */
  from?: [number, number, number],
}

export function artWash(material: T.Material, wash: Wash) {
  if (material.userData.wash || !(material as T.MeshStandardMaterial).isMeshStandardMaterial) return
  material.userData.wash = wash.name
  const before = material.onBeforeCompile, key = material.customProgramCacheKey()
  const tile = Array.isArray(wash.tile) ? wash.tile : [wash.tile, wash.tile]
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer)
    Object.assign(shader.uniforms, {
      washMap: { value: artMap(wash.name) }, washTile: { value: new T.Vector2(...tile as [number, number]) },
      washMean: { value: new T.Vector3(...wash.mean) }, washFrom: { value: new T.Vector3(...wash.from ?? [0, 0, 0]) },
      washAmount: { value: wash.amount }, washPaint: { value: wash.paint ?? 0 }, washGrey: { value: wash.grey ? 1 : 0 },
    })
    shader.vertexShader = 'varying vec3 vWash;\n' + shader.vertexShader.replace('#include <project_vertex>',
      `#include <project_vertex>
      vec4 washAt = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        washAt = instanceMatrix * washAt;
      #endif
      vWash = (modelMatrix * washAt).xyz;`)
    shader.fragmentShader = `varying vec3 vWash;
      uniform sampler2D washMap; uniform vec2 washTile; uniform vec3 washMean, washFrom; uniform float washAmount, washPaint, washGrey;\n` +
      shader.fragmentShader.replace('#include <alphamap_fragment>', `
      vec3 washTurn = abs(inverseTransformDirection(normalize(vNormal), viewMatrix)), washP = vWash - washFrom;
      vec2 washUv = washTurn.y >= max(washTurn.x, washTurn.z) ? washP.xz : washTurn.x >= washTurn.z ? washP.zy : washP.xy;
      vec3 washed = texture2D(washMap, washUv / washTile).rgb;
      vec3 washRatio = mix(washed / washMean, vec3(dot(washed, vec3(.2126, .7152, .0722)) / dot(washMean, vec3(.2126, .7152, .0722))), washGrey);
      diffuseColor.rgb *= clamp(mix(vec3(1.), washRatio, washAmount), 0., 1.6);
      diffuseColor.rgb = mix(diffuseColor.rgb, washed, washPaint);
      #include <alphamap_fragment>`)
  }
  material.customProgramCacheKey = () => key + 'art-wash'
}
