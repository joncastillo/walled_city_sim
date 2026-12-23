// Build step that changes two things inside the Three.js renderer. Neither changes the picture.
//
// Three.js sends every lamp to a shader again each time drawing switches to that shader, although the
// shader still holds the lamps it was given earlier in the same pass. With a few hundred shaders taking
// turns over a thousand draws, that was about a tenth of a frame. Here a shader gets the lamps, and the
// shadow matrices that go with them, once per pass. A pass counts anew whenever the lamps are worked out.
//
// To compare in a running game, set globalThis.__lampsEverySwitch = true: the stock behaviour comes back.
// The build fails if the Three.js text no longer matches, so an upgrade cannot drop the change silently.
import type { Plugin } from 'vite'

const edits: [string, string][] = [
  ['function WebGLLights( extensions ) {\n', 'let _lampStamp = 0;\n\nfunction WebGLLights( extensions ) {\n'],
  ['function setup( lights ) {\n\n\t\tlet r = 0, g = 0, b = 0;',
    'function setup( lights ) {\n\n\t\tstate.stamp = ++ _lampStamp;\n\t\tlet r = 0, g = 0, b = 0;'],
  ['function setupView( lights, camera ) {\n\n\t\tlet directionalLength = 0;',
    'function setupView( lights, camera ) {\n\n\t\tstate.stamp = ++ _lampStamp;\n\t\tlet directionalLength = 0;'],
  ['if ( state.useProgram( program.program ) ) {\n\n\t\t\t\trefreshProgram = true;\n\t\t\t\trefreshMaterial = true;\n\t\t\t\trefreshLights = true;\n',
    'if ( state.useProgram( program.program ) ) {\n\n\t\t\t\trefreshProgram = true;\n\t\t\t\trefreshMaterial = true;\n\t\t\t\trefreshLights = program.lampStamp !== lights.state.stamp || globalThis.__lampsEverySwitch === true;\n'],
  ['currentRenderState.state.transmissionRenderTarget[ camera.id ] );\n\n\t\t\t\tWebGLUniforms.upload( _gl, getUniformList( materialProperties ), m_uniforms, textures );\n',
    'currentRenderState.state.transmissionRenderTarget[ camera.id ] );\n\n\t\t\t\tWebGLUniforms.upload( _gl, getUniformList( materialProperties ), m_uniforms, textures );\n\t\t\t\tif ( materialProperties.needsLights && refreshLights ) program.lampStamp = lights.state.stamp;\n'],
  ['\t\t\tuniforms.hemisphereLights.needsUpdate = value;\n',
    '\t\t\tuniforms.hemisphereLights.needsUpdate = value;\n\t\t\tconst matrices = value || globalThis.__lampsEverySwitch === true;\n\t\t\tif ( uniforms.directionalShadowMatrix ) uniforms.directionalShadowMatrix.needsUpdate = matrices;\n\t\t\tif ( uniforms.spotLightMatrix ) uniforms.spotLightMatrix.needsUpdate = matrices;\n\t\t\tif ( uniforms.pointShadowMatrix ) uniforms.pointShadowMatrix.needsUpdate = matrices;\n'],
]

export function lampsOnce(): Plugin {
  return {
    name: 'lamps-once',
    apply: 'build',
    enforce: 'pre',
    transform(code, id) {
      if (!/[\\/]three[\\/]build[\\/]three\.module\.js$/.test(id.split('?')[0])) return
      for (const [find, put] of edits) {
        const parts = code.split(find)
        if (parts.length !== 2) throw Error('lamps-once: Three.js changed. Found ' + (parts.length - 1) + ' of: ' + find.trim().slice(0, 60))
        code = parts.join(put)
      }
      return { code, map: null }
    },
  }
}
