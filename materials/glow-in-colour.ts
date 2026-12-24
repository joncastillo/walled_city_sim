import type * as T from 'three'

// Tints a material's glow by the colour painted on its vertices or instances. three leaves those colours out of the
// emissive term, so a white lift glow washed red pails, dark fruit and brown bottles out to pale.
export function glowInColour(mat: T.MeshStandardMaterial) {
  if (mat.userData.glowInColour) return
  mat.userData.glowInColour = true
  // Keep whatever the material already does to its shader, weathering for one.
  const before = mat.onBeforeCompile, key = mat.customProgramCacheKey()
  mat.onBeforeCompile = (shader, renderer) => {
    before.call(mat, shader, renderer)
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      #if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
        totalEmissiveRadiance *= vColor.rgb;
      #endif`)
  }
  mat.customProgramCacheKey = () => 'glow-in-colour' + key
  mat.needsUpdate = true
}
