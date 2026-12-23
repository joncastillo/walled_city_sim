// Build step that changes two things inside the Three.js renderer. Neither changes the picture.
//
// Three.js sends every lamp to a shader again each time drawing switches to that shader, although the
// shader still holds the lamps it was given earlier in the same pass. With a few hundred shaders taking
// turns over a thousand draws, that was about a tenth of a frame. Here a shader gets the lamps, and the
// shadow matrices that go with them, once per pass. A pass counts anew whenever the lamps are worked out.
//
// How it works: a counter goes up each time Three.js works out the lamps. Each shader remembers the count
// it was last given lamps at. A shader whose count is still the current one already holds these lamps.
//
// To compare in a running game, set globalThis.__lampsEverySwitch = true: the stock behaviour comes back.
// The build fails if the Three.js text no longer matches, so an upgrade cannot drop the change silently.
import type { Plugin } from 'vite'

// One change to the Three.js text: the exact text to find, and what replaces it.
type Edit = { why: string, find: string, put: string }
const addBefore = (why: string, anchor: string, added: string): Edit => ({ why, find: anchor, put: added + anchor })
const addAfter = (why: string, anchor: string, added: string): Edit => ({ why, find: anchor, put: anchor + added })
const replace = (why: string, find: string, put: string): Edit => ({ why, find, put })

// Three.js indents with tabs. These are the indents of the places changed below.
const tabs = (count: number) => '\t'.repeat(count)
const compare = 'globalThis.__lampsEverySwitch === true'

const edits: Edit[] = [
  addBefore('The counter.',
    'function WebGLLights( extensions ) {\n',
    'let _lampStamp = 0;\n\n'),

  replace('Working out the lamps of a scene starts a new count.',
    'function setup( lights ) {\n\n' + tabs(2) + 'let r = 0, g = 0, b = 0;',
    'function setup( lights ) {\n\n' + tabs(2) + 'state.stamp = ++ _lampStamp;\n' + tabs(2) + 'let r = 0, g = 0, b = 0;'),

  replace('So does placing the lamps for a camera.',
    'function setupView( lights, camera ) {\n\n' + tabs(2) + 'let directionalLength = 0;',
    'function setupView( lights, camera ) {\n\n' + tabs(2) + 'state.stamp = ++ _lampStamp;\n' + tabs(2) + 'let directionalLength = 0;'),

  replace('On a switch to a shader, send the lamps only if it was not given these ones already.',
    'if ( state.useProgram( program.program ) ) {\n\n' + tabs(4) + 'refreshProgram = true;\n' + tabs(4) + 'refreshMaterial = true;\n' +
      tabs(4) + 'refreshLights = true;\n',
    'if ( state.useProgram( program.program ) ) {\n\n' + tabs(4) + 'refreshProgram = true;\n' + tabs(4) + 'refreshMaterial = true;\n' +
      tabs(4) + 'refreshLights = program.lampStamp !== lights.state.stamp || ' + compare + ';\n'),

  addAfter('Once the lamps have gone to a shader, it remembers the count.',
    'currentRenderState.state.transmissionRenderTarget[ camera.id ] );\n\n' + tabs(4) +
      'WebGLUniforms.upload( _gl, getUniformList( materialProperties ), m_uniforms, textures );\n',
    tabs(4) + 'if ( materialProperties.needsLights && refreshLights ) program.lampStamp = lights.state.stamp;\n'),

  addAfter('The shadow matrices go with the lamps: Three.js would send them on every material change.',
    tabs(3) + 'uniforms.hemisphereLights.needsUpdate = value;\n',
    tabs(3) + 'const matrices = value || ' + compare + ';\n' +
      tabs(3) + 'if ( uniforms.directionalShadowMatrix ) uniforms.directionalShadowMatrix.needsUpdate = matrices;\n' +
      tabs(3) + 'if ( uniforms.spotLightMatrix ) uniforms.spotLightMatrix.needsUpdate = matrices;\n' +
      tabs(3) + 'if ( uniforms.pointShadowMatrix ) uniforms.pointShadowMatrix.needsUpdate = matrices;\n'),
]

const isThreeJs = (id: string) => /[\\/]three[\\/]build[\\/]three\.module\.js$/.test(id.split('?')[0])

export function lampsOnce(): Plugin {
  return {
    name: 'lamps-once',
    apply: 'build',
    enforce: 'pre',
    transform(code, id) {
      if (!isThreeJs(id)) return
      for (const { why, find, put } of edits) {
        const parts = code.split(find)
        // Each text must be there exactly once, or this is not the Three.js the edits were written for.
        if (parts.length !== 2) throw Error('lamps-once: Three.js changed. Found ' + (parts.length - 1) + ' places for: ' + why)
        code = parts.join(put)
      }
      return { code, map: null }
    },
  }
}
