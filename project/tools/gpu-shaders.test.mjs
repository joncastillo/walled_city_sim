import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { changes } from '../../engine/gpu-shaders/changes.ts'
import { definesOf, takeApart } from '../../engine/gpu-shaders/source.ts'
import { preprocess } from '../../engine/gpu-shaders/tokens.ts'
import { translate } from '../../engine/gpu-shaders/translate.ts'
import { backLight } from '../materials/back-light.ts'
import { skinLight } from '../components/characters/people/fitted-skin.ts'

const wgsl = (main, head = '') => translate(head, [main], {}, {}, 'fragment').code
const text = (code, defines = {}) => preprocess(code, defines).map(one => one.text).join(' ')

test('the # lines are settled as a browser does it', () => {
  assert.equal(text('#ifdef A\na\n#elif defined( B ) && B > 1\nb\n#else\nc\n#endif', { B: '2' }), 'b')
  assert.equal(text('#define twice(x) (x*2.)\n#define N 3\ntwice(N + 1.) // not #here'), '( 3 + 1. * 2. )')
  assert.equal(text('#if 0\n#if 1\na\n#endif\n#else\nb\n#endif'), 'b')
})

test('what WebGPU does not do by itself is written out', () => {
  assert.match(wgsl('vec3 a = max(vec3(1.), 0.);'), /g_a = max\(vec3<f32>\(1\.\), vec3<f32>\(0\.\)\);/)
  assert.match(wgsl('vec3 a; a.zx = vec2(1., 2.);'), /g_a\.z = t0\.x; g_a\.x = t0\.y;/)
  assert.match(wgsl('vec3 a; a.xy *= 2.;'), /let t0 = g_a\.xy \* 2\.;/)
  assert.match(wgsl('float a = 1. > 0. ? 2. : 3.;'), /select\(3\., 2\., \(1\. > 0\.\)\)/)
  // Rows are counted the other way.
  assert.match(wgsl('float a = dFdy(1.);'), /-dpdy/)
})

test('a function can fill what it is given', () => {
  const code = wgsl('float a = 1.; add(a, 2.);', 'void add(inout float to, float more) { to += more; }')
  assert.match(code, /var t0 = g_a;\nf_add\(&t0, 2\.\);\ng_a = t0;/)
})

test('what cannot be read is an error, not a wrong picture', () => {
  assert.throws(() => wgsl('float a = nothing(1.);'), /Unknown function nothing/)
  assert.throws(() => wgsl('float a = b;'), /Unknown name b/)
})

test('a patched finish of every kind comes apart, and its own code is kept', () => {
  for (const [kind, name] of [['MeshStandardMaterial', 'physical'], ['MeshLambertMaterial', 'lambert'], ['MeshPhongMaterial', 'phong'],
    ['MeshBasicMaterial', 'basic']]) {
    const { vertexShader: vertex, fragmentShader } = T.ShaderLib[name], material = new T[kind]({ map: new T.Texture() })
    const fragment = 'uniform float dirt;\n' + fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\ndiffuseColor.rgb *= dirt;')
    const defines = definesOf(material, new T.Mesh(), new T.BufferGeometry())
    const finish = takeApart(vertex, fragment, { vertex, fragment: fragmentShader }, defines)
    assert.ok(finish.fragment.globals.some(one => one.name === 'dirt' && one.kind === 'uniform'), kind)
    assert.match(finish.fragment.code, /g_diffuseColor\.x = /)
    assert.deepEqual(finish.fragment.pictures, ['map'])
    assert.ok(!finish.tints && !finish.moves && !finish.bends && finish.fogged, kind)
  }
})

test('an open weave keeps its own partial coverage only on a multisampled target', () => {
  const { vertexShader: vertex, fragmentShader } = T.ShaderLib.physical
  const material = new T.MeshStandardMaterial({ alphaMap: new T.Texture(), alphaTest: .5, alphaToCoverage: true })
  const mesh = new T.Mesh(new T.PlaneGeometry(), material)
  const patch = fragmentShader.replace('#include <alphamap_fragment>', `
    float cover = texture2D( alphaMap, vAlphaMapUv ).g;
    #ifdef ALPHA_TO_COVERAGE
      if ( cover < .12 ) discard;
      diffuseColor.a = cover;
    #else
      if ( cover < .5 ) discard;
    #endif
  `).replace('#include <alphatest_fragment>', '')
  const draw = (samples, fragment = patch) => {
    const defines = definesOf(material, mesh, mesh.geometry, samples)
    const { code } = takeApart(vertex, fragment, { vertex, fragment: fragmentShader }, defines).fragment
    return { defines, code }
  }
  const four = draw(4)
  assert.ok('ALPHA_TO_COVERAGE' in four.defines && !('OPAQUE' in four.defines))
  assert.match(four.code, /g_diffuseColor\.w = g_cover/)
  assert.doesNotMatch(four.code, /g_alphaTest/)
  for (const samples of [0, 1]) {
    const one = draw(samples)
    assert.ok(!('ALPHA_TO_COVERAGE' in one.defines) && 'OPAQUE' in one.defines)
    assert.match(one.code, /g_cover < \.5/)
    assert.doesNotMatch(one.code, /g_diffuseColor\.w = g_cover/)
  }
  // A normal cutout still uses the stock alpha test, including Three's softer multisample edge.
  assert.match(draw(4, fragmentShader).code, /g_alphaTest \+ fwidth\(g_diffuseColor\.w\)/)
  material.alphaToCoverage = false
  assert.match(draw(4, fragmentShader).code, /g_diffuseColor\.w < g_alphaTest/)
})

test('cloth and leaves keep their back-light uniform for direct lamps', () => {
  const { vertexShader: vertex, fragmentShader } = T.ShaderLib.physical
  const defines = definesOf(new T.MeshStandardMaterial(), new T.Mesh(), new T.BufferGeometry())
  for (const type of ['float', 'vec3']) {
    const fragment = fragmentShader.replace('#include <lights_physical_pars_fragment>', backLight(type))
    const finish = takeApart(vertex, fragment, { vertex, fragment: fragmentShader }, defines)
    assert.ok(finish.backlit)
    assert.equal(finish.fragment.globals.find(one => one.name === 'through')?.type, type)
  }
  assert.ok(!takeApart(vertex, fragmentShader, { vertex, fragment: fragmentShader }, defines).backlit)
})

test('the skin shader supplies its own per-channel spread for diffuse light', () => {
  const { vertexShader: vertex, fragmentShader } = T.ShaderLib.physical
  const defines = definesOf(new T.MeshPhysicalMaterial(), new T.Mesh(), new T.BufferGeometry())
  const read = fragment => takeApart(vertex, fragment, { vertex, fragment: fragmentShader }, defines).wrapWidth
  assert.equal(read(fragmentShader), undefined)
  const skin = skinLight(fragmentShader)
  assert.deepEqual(read(skin), [.55, .47, .41])
  assert.deepEqual(read(skin.replace('.55, .47, .41', '.4, .3, .2')), [.4, .3, .2])
  assert.equal(read(skin.replace('wrap * directLight.color', 'directLight.color')), undefined)
})

test('a thing is sent again only when a value that its finish reads has changed', () => {
  const material = new T.MeshStandardMaterial({ map: new T.Texture() }), object = new T.Mesh(), dirt = { value: new T.Color(1, 0, 0) }
  material.onBeforeCompile = shader => { shader.uniforms.dirt = dirt }
  const finish = { vertex: { globals: [], pictures: [] },
    fragment: { globals: [{ name: 'dirt', kind: 'uniform', type: 'vec3' }], pictures: ['map'] } }
  const changed = changes(finish), thing = { object, material }
  assert.equal(changed(thing, 1), true)
  assert.equal(changed(thing, 2), false)
  dirt.value.g = 1
  assert.equal(changed(thing, 3), true)
  assert.equal(changed(thing, 4), false)
  material.map.needsUpdate = true
  assert.equal(changed(thing, 5), true)
  // Two things with one material both hear of it.
  const other = { object: new T.Mesh(), material }
  changed(other, 6)
  dirt.value.b = 1
  assert.deepEqual([changed(thing, 7), changed(other, 7)], [true, true])
})

test('a shared shader reads each material and its current texture transform', () => {
  const make = () => new T.MeshStandardMaterial({ map: new T.Texture(), color: 0x336699 })
  const first = { object: new T.Mesh(), material: make() }, second = { object: new T.Mesh(), material: make() }
  const custom = { diffuse: { value: new T.Color(0xff0000) } }
  second.material.onBeforeCompile = shader => { shader.uniforms = custom }
  const globals = ['diffuse', 'mapTransform', 'opacity'].map(name => ({ kind: 'uniform', name, type: 'float' }))
  const changed = changes({ vertex: { globals, pictures: [] }, fragment: { globals: [], pictures: ['map'] } })
  const frame = i => [changed(first, i), changed(second, i)]
  assert.deepEqual(frame(1), [true, true])
  assert.deepEqual(frame(2), [false, false])
  first.material.color.r = second.material.color.r = .5
  assert.deepEqual(frame(3), [true, false])
  custom.diffuse = { value: new T.Color(0x00ff00) }
  assert.deepEqual(frame(4), [false, true])
  first.material.map.offset.x = .25
  second.material.map.matrixAutoUpdate = false
  second.material.map.offset.x = .5
  assert.deepEqual(frame(5), [true, false])
  second.material.map.updateMatrix()
  first.material.opacity = .3
  assert.deepEqual(frame(6), [true, true])
  assert.deepEqual(frame(7), [false, false])
  second.material.map = new T.Texture()
  assert.deepEqual(frame(8), [false, true])
})

test('painted colours of three and four parts, and those of copies, reach the finish', () => {
  const { vertexShader: vertex, fragmentShader } = T.ShaderLib.physical
  const fragment = fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb;')
  const painted = parts => new T.BufferGeometry().setAttribute('color', new T.BufferAttribute(new Float32Array(parts), parts))
  const copies = new T.InstancedMesh(new T.BufferGeometry(), undefined, 1)
  copies.setColorAt(0, new T.Color())
  const material = new T.MeshStandardMaterial({ vertexColors: true })
  for (const [look, object, geometry, type] of [[material, new T.Mesh(), painted(3), 'vec3'], [material, new T.Mesh(), painted(4), 'vec4'],
    [new T.MeshStandardMaterial(), copies, new T.BufferGeometry(), 'vec3']]) {
    const finish = takeApart(vertex, fragment, { vertex, fragment: fragmentShader }, definesOf(look, object, geometry))
    assert.equal(finish.fragment.globals.find(one => one.name === 'vColor').type, type)
    if (type === 'vec4') assert.equal(finish.vertex.globals.find(one => one.name === 'color').type, 'vec4')
    assert.match(finish.vertex.code, object === copies ? /g_vColor.*g_instanceColor|g_instanceColor/ : /g_vColor.*g_color/)
    assert.match(finish.fragment.code, /g_diffuseColor[^\n]*g_vColor|t0[^\n]*g_vColor/)
  }
})

test('a particle that supplies its own projection is drawn with its offsets and opacity', () => {
  const { vertexShader, fragmentShader } = T.ShaderLib.basic
  const vertex = 'attribute vec3 puff; varying float fade;\n' + vertexShader.replace('#include <project_vertex>', [
    'vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.);',
    'mvPosition.xy += mat2(1., 0., 0., 1.) * puff.xy;',
    'fade = puff.z;',
    'gl_Position = projectionMatrix * mvPosition;',
  ].join('\n'))
  const fragment = 'varying float fade;\n' + fragmentShader.replace('#include <map_fragment>', 'diffuseColor.a *= fade;')
  const result = takeApart(vertex, fragment, { vertex: vertexShader, fragment: fragmentShader }, {})
  assert.equal(result.places, true)
  assert.equal(result.moves, false)
  assert.match(result.vertex.code, /g_puff\.xy/)
  assert.match(result.fragment.code, /g_fade/)
  assert.equal(result.vertex.code.match(/g_gl_Position =/g).length, 1)
})
