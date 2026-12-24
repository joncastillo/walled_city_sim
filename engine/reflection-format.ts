import * as T from 'three'
import type { Reflector } from 'three/addons/objects/Reflector.js'

// Three.js builds a separate shader for each colour format it draws into. On Mid the game draws straight to the
// screen (sRGB) while a reflection was drawn into a linear picture. So every material seen in both had two
// shaders, and Three.js checked every material again each time the view and the reflection took turns, twice a
// frame. On 2026-12-24 that was 425 extra shaders, all built inside the first frame of play.
//
// Here a reflection is stored the way the screen is, so both use one shader. The mirror's own shader turns the
// colour back to linear as it reads it. On High the view itself goes into a linear picture (engine/lens.ts),
// which already matches, so nothing changes there.
let direct = false

// Say, before the scene is built, whether the view is drawn straight to the screen.
export function viewDrawnToScreen(value: boolean) { direct = value }

const read = `
vec4 mirrored(sampler2D picture, vec2 at) { return sRGBTransferEOTF(max(texture2D(picture, at), 0.)); }
vec4 mirroredProj(sampler2D picture, vec4 at) { return sRGBTransferEOTF(max(texture2DProj(picture, at), 0.)); }
`

// Call once the mirror's shader has its final text. A second call does nothing.
export function storeLikeScreen(mirror: Reflector) {
  if (!direct) return
  const target = mirror.getRenderTarget(), material = mirror.material as T.ShaderMaterial
  // Three.js picks the shader by this mark: a target with it is treated as a screen in its own colour space.
  if ('isXRRenderTarget' in target) return
  Object.assign(target, { isXRRenderTarget: true })
  target.texture.colorSpace = T.SRGBColorSpace
  material.fragmentShader = read + material.fragmentShader
    .replace(/texture2DProj\(\s*tDiffuse/g, 'mirroredProj(tDiffuse')
    .replace(/texture2D\(\s*tDiffuse/g, 'mirrored(tDiffuse')
}
