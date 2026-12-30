// Mends pictures in the WebGPU renderer of Three.js in both local previews and builds.
//
// Three.js works out a shader once for all materials that need the same one, and copies its list of pictures for each
// thing it draws. When the first of those pictures was disposed, the list lost it, and the next thing with that shader
// stopped the game: "Invalid value used as weak map key". That happens as pieces of the street come and go. Here a list
// takes the picture that the material wears now. A picture given up earlier also no longer empties a list that has
// moved on to another.
//
// A picture with ready-made smaller sizes (engine/sharp-pictures.ts) can be larger than the one it had before, and its
// points can be plain ones instead of squeezed blocks. The WebGL renderer takes both; here the WebGPU one does too.
//
// Something new comes in over a moment (engine/fade-in.ts). A card has to be told beforehand that a finish will be mixed
// with what is behind it, so a second one is made of the same shader when it is first needed.
//
// The build fails if the Three.js text no longer matches, so an upgrade cannot drop the change silently.
import type { Plugin } from 'vite'

const tabs = (count: number) => '\t'.repeat(count)
const drawLists = `if ( this.opaque === true && opaqueObjects.length > 0 ) this._renderObjects( opaqueObjects, camera, sceneRef, lightsNode );
${tabs(2)}if ( this.transparent === true && transparentObjects.length > 0 ) this._renderTransparents( transparentObjects, transparentDoublePassObjects, camera, sceneRef, lightsNode );`
const restore = `// restore render tree

${tabs(2)}nodeFrame.renderId = previousRenderId;

${tabs(2)}this._currentRenderContext = previousRenderContext;
${tabs(2)}this._currentRenderObjectFunction = previousRenderObjectFunction;
${tabs(2)}this._compilationPromises = previousCompilationPromises;

${tabs(2)}this._handleObjectFunction = this._renderObjectDirect;`
// The shader graph walker otherwise boxes strings and numbers for prototype checks on every node.
const childLoop = `function* getNodeChildren( node, toJSON = false ) {

${tabs(1)}for ( const property of Object.getOwnPropertyNames( node ) ) {

${tabs(2)}// Ignore private properties.
${tabs(2)}if ( property.startsWith( '_' ) === true ) continue;

${tabs(2)}const object = node[ property ];`
const edits = [{
  why: 'Use one list of potential casters for all six views of a fixture.',
  find: 'const children = object.children;',
  put: 'const children = object.isScene && camera.userData.fixtureChildren ? camera.userData.fixtureChildren() : object.children;',
}, {
  why: 'Shadow cameras see the same world matrices as the view that triggered them.',
  find: 'if ( scene.matrixWorldAutoUpdate === true ) scene.updateMatrixWorld();',
  put: `if ( scene.matrixWorldAutoUpdate === true &&
      ! ( previousRenderContext && scene.overrideMaterial?.isShadowPassMaterial && this._currentRenderObjectFunction?.shadowType !== undefined ) ) scene.updateMatrixWorld();`,
}, {
  why: 'Apply the shadow draw filter before testing bounds and sorting. Still visit children and lights.',
  find: '} else if ( object.isMesh || object.isLine || object.isPoints ) {\n\n' + tabs(4) + 'const frustum = camera.isArrayCamera ? _frustumArray : _frustum;',
  put: `} else if ( ( object.isMesh || object.isLine || object.isPoints ) &&
      ( ! clippingContext.shadowPass || this._currentRenderObjectFunction?.shadowType === undefined || object.castShadow === true ||
        ( object.receiveShadow && this._currentRenderObjectFunction.shadowType === VSMShadowMap ) ) ) {
        const frustum = camera.isArrayCamera ? _frustumArray : _frustum;`,
}, {
  why: 'Release build-only node graphs after the renderer has captured the shader and its live bindings.',
  find: 'nodeBuilderCache.set( cacheKey, nodeBuilderState );',
  put: `// Some update callbacks retain the builder. The renderer uses a new
    // builder for every cache miss. Leave the state, bindings, update lists
    // and context intact, but discard the completed graph traversal.
    nodeBuilder.cache = nodeBuilder.globalCache = new NodeCache();
    nodeBuilder.flowsData = new WeakMap();
    nodeBuilder.nodes = [];
    nodeBuilder.sequentialNodes = [];
    nodeBuilder.hashNodes = {};
    nodeBuilder.flowNodes = { vertex: [], fragment: [], compute: [] };
    nodeBuilderCache.set( cacheKey, nodeBuilderState );`,
}, {
  why: 'Only objects and functions can hold shader children.',
  find: childLoop,
  put: childLoop + `
    if ( object == null || ( typeof object !== 'object' && typeof object !== 'function' ) ) continue;`,
}, {
  why: 'Let the page yield between groups in compileAsync, without projecting the whole scene again.',
  find: drawLists + '\n\n' + tabs(2) + restore,
  put: `try {
      if ( this.prepareDrawList ) {
        const twice = new Set( transparentDoublePassObjects );
        const draw = ( transparent, first, end ) => {
          if ( transparent ) {
            const list = transparentObjects.slice( first, end );
            this._renderTransparents( list, twice.size ? list.filter( item => twice.has( item ) ) : [], camera, sceneRef, lightsNode );
          } else {
            this._renderObjects( opaqueObjects.slice( first, end ), camera, sceneRef, lightsNode );
          }
        };
        await this.prepareDrawList( this.opaque === true ? opaqueObjects.length : 0, this.transparent === true ? transparentObjects.length : 0, draw, compilationPromises );
      } else {
        ${drawLists}
      }
    } finally {
      ${restore}
    }`,
}, {
  why: 'Take the picture of now before a list is sent.',
  find: '_init( bindGroup ) {\n\n' + tabs(2) + 'for ( const binding of bindGroup.bindings ) {\n',
  put: '_init( bindGroup ) {\n\n' + tabs(2) + 'for ( const binding of bindGroup.bindings ) {\n\n' +
    tabs(3) + 'if ( binding.isSampler && binding.texture === null && binding.textureNode ) binding.texture = binding.textureNode.value;\n',
}, {
  why: 'Only the picture that a list still holds empties it.',
  find: 'const onDispose = () => {\n\n' + tabs(3) + 'this._texture = null;\n',
  put: 'const onDispose = () => {\n\n' + tabs(3) + 'if ( this._texture !== value ) return;\n' + tabs(3) + 'this._texture = null;\n',
}, {
  why: 'The size on the card is that of the largest ready-made size.',
  find: 'let image = texture.images ? texture.images[ 0 ] : texture.image;\n',
  put: 'let image = texture.images ? texture.images[ 0 ] : texture.image;\n' +
    tabs(2) + 'if ( texture.isCompressedTexture === true && texture.mipmaps.length > 0 ) image = texture.mipmaps[ 0 ];\n',
}, {
  why: 'Plain points have a plain format.',
  find: 'if ( texture.isCompressedTexture === true || texture.isCompressedArrayTexture === true ) {\n\n' + tabs(2) + 'switch ( format ) {',
  put: 'if ( ( texture.isCompressedTexture === true && format !== RGBAFormat ) || texture.isCompressedArrayTexture === true ) {\n\n' +
    tabs(2) + 'switch ( format ) {',
}, {
  why: 'And are sent as plain points.',
  find: 'if ( texture.isDataTexture ) {\n\n' + tabs(3) + 'if ( mipmaps.length > 0 ) {',
  put: 'if ( texture.isDataTexture || ( texture.isCompressedTexture && texture.format === RGBAFormat ) ) {\n\n' +
    tabs(3) + 'if ( mipmaps.length > 0 ) {',
}, {
  why: 'Remember how a finish was made.',
  find: 'if ( promises === null ) {\n\n' + tabs(3) + 'pipelineData.pipeline = device.createRenderPipeline( pipelineDescriptor );',
  put: 'pipelineData.descriptor = pipelineDescriptor;\n\n' + tabs(2) +
    'if ( promises === null ) {\n\n' + tabs(3) + 'pipelineData.pipeline = device.createRenderPipeline( pipelineDescriptor );',
}, {
  why: 'A shader that the card refuses leaves its own thing out. Three.js waited for it on the loading screen for good.',
  find: 'pipelineData.pipeline = pipeline;\n' + tabs(5) + 'resolve();\n\n' + tabs(4) + '} );',
  put: 'pipelineData.pipeline = pipeline;\n' + tabs(5) + 'resolve();\n\n' + tabs(4) +
    '}, error => { console.error( pipelineDescriptor.label + " cannot be drawn.", error ); resolve(); } );',
}, {
  why: 'Mix a thing that is coming in, and leave out one that is still being built.',
  find: 'const pipelineGPU = this.get( pipeline ).pipeline;\n\n' + tabs(2) + 'const index = renderObject.getIndex();',
  put: `const pipelineData = this.get( pipeline ), share = this.mixShare ?? 1;
    let pipelineGPU = pipelineData.pipeline;
    if ( pipelineGPU === undefined ) return;
    if ( share < 1 && renderContextData.currentPass ) {
      if ( pipelineData.mixed === undefined ) {
        const { descriptor } = pipelineData, how = { srcFactor: 'constant', dstFactor: 'one-minus-constant', operation: 'add' };
        const targets = descriptor.fragment.targets.map( one => ( { ...one, blend: { color: how, alpha: how } } ) );
        pipelineData.mixed = null;
        this.device.createRenderPipelineAsync( { ...descriptor, fragment: { ...descriptor.fragment, targets } } )
          .then( made => { pipelineData.mixed = made; }, () => {} );
      }
      if ( pipelineData.mixed ) {
        pipelineGPU = pipelineData.mixed;
        renderContextData.currentPass.setBlendConstant( [ share, share, share, share ] );
      } else if ( share < .5 ) return;
    }
    const index = renderObject.getIndex();`,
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
