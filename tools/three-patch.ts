// Build step that changes a few things inside the Three.js renderer. None of them changes the picture.
//
// 1. Lamps once per pass.
// Three.js sends every lamp to a shader again each time drawing switches to that shader, although the
// shader still holds the lamps it was given earlier in the same pass. With a few hundred shaders taking
// turns over a thousand draws, that was about a tenth of a frame. Here a shader gets the lamps, and the
// shadow matrices that go with them, once per pass. A pass counts anew whenever the lamps are worked out.
//
// How it works: a counter goes up each time Three.js works out the lamps. Each shader remembers the count
// it was last given lamps at. A shader whose count is still the current one already holds these lamps.
//
// To compare in a running game, set globalThis.__lampsEverySwitch = true: the stock behaviour comes back.
//
// 2. All point lamps in one buffer.
// Even once per pass, 16 lamps for each of 240 shaders were about 7,000 calls a frame, all with the same
// numbers. When globalThis.__lampBuffer is true before the first shader is built, the shaders read the point
// lamps from one shared buffer instead (a "uniform block"), and the numbers are sent once per pass.
// The game switches it on for computers (apps-project/main.ts). ?lamps=each is the old way, to compare.
//
// 3. Still things that look alike in one call.
// engine/shared-shapes.ts puts the shapes of still meshes into shared lists. Here Three.js draws a mesh from its slice
// of such a list, and draws neighbours in the sorted order together where material and list are the same.
// globalThis.__drawAlone = true draws each by itself again, to compare in a running game.
//
// 4. No second copy of the face shapes.
// Three.js gathers the shapes a face can take into one long list for the card and kept that list, 29 MB in the alley.
// It is dropped once sent. If the card is lost, Three.js gathers it again from the mesh.
//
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

// Three.js text that is added whole. 'pieceAnswers' holds the card's answers for the view that is being drawn
// (engine/batch-visibility.ts), four numbers for each box it was asked about, the first of them 0 when it is to be drawn.
export const gather = `
let _slices = 0, _sliceStarts = new Int32Array( 256 ), _sliceCounts = new Int32Array( 256 );
function addSlice( start, count, bytes ) {
	// One that follows straight on lengthens the one before it.
	if ( _slices > 0 && _sliceStarts[ _slices - 1 ] + _sliceCounts[ _slices - 1 ] * bytes === start * bytes ) {
		_sliceCounts[ _slices - 1 ] += count;
		return;
	}
	if ( _slices === _sliceStarts.length ) {
		const starts = _sliceStarts, counts = _sliceCounts;
		_sliceStarts = new Int32Array( _slices * 2 );
		_sliceCounts = new Int32Array( _slices * 2 );
		_sliceStarts.set( starts );
		_sliceCounts.set( counts );
	}
	_sliceStarts[ _slices ] = start * bytes;
	_sliceCounts[ _slices ++ ] = count;
}
function gatherSlices( renderList, first, answers ) {
	const { object, material } = renderList[ first ], { kin, shape } = object.slice;
	// One with a draw step of its own, such as a mesh that fades in, goes by itself.
	if ( Object.hasOwn( object, 'onBeforeRender' ) || globalThis.__drawAlone === true ) return first;
	const bytes = shape.index.array.BYTES_PER_ELEMENT;
	let last = first;
	for ( ; last < renderList.length; last ++ ) {
		const item = renderList[ last ], slice = item.object.slice;
		// See-through things keep their own turn, but their pieces out of sight are left out as well.
		if ( last > first && ( material.transparent === true || slice === undefined || slice.kin !== kin ||
			item.material !== material || Object.hasOwn( item.object, 'onBeforeRender' ) ) ) break;
		const pieces = slice.pieces;
		if ( ! answers || pieces === undefined || pieces.slot < 0 ) addSlice( slice.start, slice.count, bytes );
		else for ( let i = 0, from = 0; i < pieces.ends.length; from = pieces.ends[ i ++ ] )
			if ( answers[ ( pieces.slot + i ) * 4 ] === 0 ) addSlice( slice.start + from, pieces.ends[ i ] - from, bytes );
	}
	// Nothing in sight after all: one empty piece, as none at all would mean the whole mesh.
	if ( _slices === 0 ) addSlice( object.slice.start, 0, bytes );
	return last - 1;
}
`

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

  addAfter('Marking the lamps costs a dozen writes for each material. Skip it when they already carry this mark.',
    'function markUniformsLightsNeedsUpdate( uniforms, value ) {\n\n',
    tabs(3) + 'if ( uniforms.lampsMarked === value && ' + compare + ' === false ) return;\n' + tabs(3) + 'uniforms.lampsMarked = value;\n'),

  addAfter('The shadow matrices go with the lamps: Three.js would send them on every material change.',
    tabs(3) + 'uniforms.hemisphereLights.needsUpdate = value;\n',
    tabs(3) + 'const matrices = value || ' + compare + ';\n' +
      tabs(3) + 'if ( uniforms.directionalShadowMatrix ) uniforms.directionalShadowMatrix.needsUpdate = matrices;\n' +
      tabs(3) + 'if ( uniforms.spotLightMatrix ) uniforms.spotLightMatrix.needsUpdate = matrices;\n' +
      tabs(3) + 'if ( uniforms.pointShadowMatrix ) uniforms.pointShadowMatrix.needsUpdate = matrices;\n'),

  replace('A shader can read the point lamps from the shared buffer.',
    '\\tuniform PointLight pointLights[ NUM_POINT_LIGHTS ];\\n',
    '\\t#ifdef LAMP_BUFFER\\n\\t\\tlayout( std140 ) uniform LampBuffer { PointLight pointLights[ NUM_POINT_LIGHTS ]; };\\n' +
      '\\t#else\\n\\t\\tuniform PointLight pointLights[ NUM_POINT_LIGHTS ];\\n\\t#endif\\n'),

  addAfter('The switch for it, at the top of every fragment shader.',
    'prefixFragment = [\n\n' + tabs(3) + 'generatePrecision( parameters ),\n',
    tabs(3) + "globalThis.__lampBuffer === true ? '#define LAMP_BUFFER' : '',\n"),

  addBefore('A number inside a shared buffer has no address of its own, so there is nothing to set.',
    'parseUniform( info, addr, this );\n',
    'if ( addr === null ) continue;\n' + tabs(3)),

  addBefore('Sends the point lamps to the shared buffer. Each lamp fills 12 numbers: place, a gap, colour, reach, fall-off, a gap.',
    'function setProgram( camera, scene, geometry, material, object ) {\n',
    [
      'let _lampBuffer = null, _lampNumbers = new Float32Array( 0 ), _lampsSent = - 1;',
      'function sendLamps( state ) {',
      '\t_lampsSent = state.stamp;',
      '\tif ( state.point.length === 0 ) return;',
      '\tif ( _lampNumbers.length < state.point.length * 12 ) _lampNumbers = new Float32Array( state.point.length * 12 );',
      '\tstate.point.forEach( ( lamp, i ) => {',
      '\t\tlamp.position.toArray( _lampNumbers, i * 12 );',
      '\t\tlamp.color.toArray( _lampNumbers, i * 12 + 4 );',
      '\t\t_lampNumbers[ i * 12 + 7 ] = lamp.distance;',
      '\t\t_lampNumbers[ i * 12 + 8 ] = lamp.decay;',
      '\t} );',
      '\t_lampBuffer ??= _gl.createBuffer();',
      '\t// Shaders look for the block at place 0 unless told otherwise.',
      '\t_gl.bindBufferBase( _gl.UNIFORM_BUFFER, 0, _lampBuffer );',
      '\t_gl.bufferData( _gl.UNIFORM_BUFFER, _lampNumbers, _gl.DYNAMIC_DRAW );',
      '}',
    ].join('\n' + tabs(2)) + '\n\n' + tabs(2)),

  addBefore('Send them when the next shader belongs to a pass whose lamps are not in the buffer.',
    'let refreshProgram = false;\n',
    'if ( globalThis.__lampBuffer === true && materialProperties.needsLights && _lampsSent !== lights.state.stamp ) sendLamps( lights.state );\n\n' + tabs(3)),

  addAfter('A graphics card that was lost has lost the buffer too.',
    '_isContextLost = false;\n\n' + tabs(3) + 'const infoAutoReset = info.autoReset;\n',
    tabs(3) + '_lampBuffer = null;\n' + tabs(3) + '_lampsSent = - 1;\n'),

  addBefore('Tells the game that this renderer can draw slices of shared shapes (engine/shared-shapes.ts).',
    'this.renderBufferDirect = function ( camera, scene, geometry, material, object, group ) {\n',
    'this.drawsSlices = true;\n\n' + tabs(2)),

  addBefore('Lets the game send a shared shape before anything shows it (engine/send-pictures.ts).',
    'this.drawsSlices = true;\n',
    [
      'this.sendShape = function ( mesh ) {',
      '\t// Nothing may be set up for drawing meanwhile, or the list of triangles would end up in that set-up.',
      '\tbindingStates.reset();',
      '\tobjects.update( mesh );',
      '\tattributes.update( mesh.slice.shape.index, _gl.ELEMENT_ARRAY_BUFFER );',
      '};',
    ].join('\n' + tabs(2)) + '\n\n' + tabs(2)),

  replace('A mesh with a slice is drawn from its shared shape, so that is what goes to the card.',
    'const geometry = object.geometry;\n' + tabs(2) + 'const buffergeometry = geometries.get( object, geometry );\n',
    'const geometry = object.slice !== undefined ? object.slice.shape : object.geometry;\n' + tabs(2) +
      'const buffergeometry = geometries.get( object, geometry );\n'),

  addBefore('Of the shared shape, only its own triangles.',
    'const drawCount = drawEnd - drawStart;\n',
    'if ( object.slice !== undefined ) {\n\n' + tabs(4) + 'drawStart = object.slice.start;\n' +
      tabs(4) + 'drawEnd = drawStart + object.slice.count;\n\n' + tabs(3) + '}\n\n' + tabs(3)),

  replace('Or only what was collected: its own pieces in sight, and those of the neighbours that go with it, in one call.',
    'if ( object.isBatchedMesh ) {\n\n' + tabs(4) + 'if ( object._multiDrawInstances !== null ) {\n',
    'if ( _slices > 0 ) {\n\n' + tabs(4) + 'renderer.renderMultiDraw( _sliceStarts, _sliceCounts, _slices );\n\n' +
      tabs(3) + '} else if ( object.isBatchedMesh ) {\n\n' + tabs(4) + 'if ( object._multiDrawInstances !== null ) {\n'),

  addBefore('Collects what goes in one call, and returns the last thing in the sorted list that is part of it.',
    'function renderObjects( renderList, scene, camera ) {\n',
    gather.trim().split('\n').join('\n' + tabs(2)) + '\n\n' + tabs(2)),

  replace('Draw each such group once.',
    'if ( object.layers.test( camera.layers ) ) {\n\n' + tabs(5) + 'renderObject( object, scene, camera, geometry, material, group );\n',
    'if ( object.layers.test( camera.layers ) ) {\n\n' + tabs(5) + 'if ( object.slice !== undefined ) i = gatherSlices( renderList, i, _this.pieceAnswers );\n' +
      tabs(5) + 'renderObject( object, scene, camera, geometry, material, group );\n' + tabs(5) + '_slices = 0;\n'),

  addAfter('The page keeps no copy of the face shapes once the card has them.',
    'texture.type = FloatType;\n' + tabs(3) + 'texture.needsUpdate = true;\n',
    tabs(3) + 'texture.onUpdate = () => { texture.image.data = null; };\n'),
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
