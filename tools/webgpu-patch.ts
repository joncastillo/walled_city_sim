// Mends pictures in the WebGPU renderer of Three.js in both local previews and builds.
//
// Three.js works out a shader once for all materials that need the same one, and copies its list of pictures for each
// thing it draws. When the first of those pictures was disposed, the list lost it, and the next thing with that shader
// stopped the game: "Invalid value used as weak map key". That happens as pieces of the street come and go. Here a list
// takes the picture that the material wears now. A picture given up earlier also no longer empties a list that has
// moved on to another.
//
// The build fails if the Three.js text no longer matches, so an upgrade cannot drop the change silently.
import type { Plugin } from 'vite'

const tabs = (count: number) => '\t'.repeat(count)
const edits = [{
  why: 'Take the picture of now before a list is sent.',
  find: '_init( bindGroup ) {\n\n' + tabs(2) + 'for ( const binding of bindGroup.bindings ) {\n',
  put: '_init( bindGroup ) {\n\n' + tabs(2) + 'for ( const binding of bindGroup.bindings ) {\n\n' +
    tabs(3) + 'if ( binding.isSampler && binding.texture === null && binding.textureNode ) binding.texture = binding.textureNode.value;\n',
}, {
  why: 'Only the picture that a list still holds empties it.',
  find: 'const onDispose = () => {\n\n' + tabs(3) + 'this._texture = null;\n',
  put: 'const onDispose = () => {\n\n' + tabs(3) + 'if ( this._texture !== value ) return;\n' + tabs(3) + 'this._texture = null;\n',
}]

export function webgpuPictures(): Plugin {
  return {
    name: 'webgpu-pictures',
    enforce: 'pre',
    // Transform the same Three.js modules in dev instead of serving an unpatched optimized copy.
    config: () => ({ optimizeDeps: { exclude: ['three'] } }),
    transform(code, id) {
      if (!/[\\/]three[\\/]build[\\/]three\.webgpu\.js$/.test(id.split('?')[0])) return
      for (const { why, find, put } of edits) {
        const parts = code.split(find)
        if (parts.length !== 2) throw Error('webgpu-pictures: Three.js changed. Found ' + (parts.length - 1) + ' places for: ' + why)
        code = parts.join(put)
      }
      return { code, map: null }
    },
  }
}
