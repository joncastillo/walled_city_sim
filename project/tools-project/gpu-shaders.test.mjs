import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { definesOf, takeApart } from '../../engine/gpu-shaders/source.ts'
import { preprocess } from '../../engine/gpu-shaders/tokens.ts'
import { translate } from '../../engine/gpu-shaders/translate.ts'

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
