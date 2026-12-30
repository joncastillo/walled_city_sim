import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { BackSide, DoubleSide, FrontSide } from 'three'
import { compileInTurns } from '../../engine/webgpu-compile.ts'
import { webgpuPictures } from '../../tools/webgpu-patch.ts'

// Run the actual compile loop and glass passes from the installed, transformed Three.js.
const file = new URL(import.meta.resolve('three/webgpu'))
const code = webgpuPictures().transform(readFileSync(file, 'utf8'), file.pathname).code
function method(signature) {
  const at = code.indexOf('\n\t' + signature)
  assert.notEqual(at, -1)
  return code.slice(at, code.indexOf('\n\t}\n', at) + 3)
}
const methods = new Function('BackSide', 'DoubleSide', 'FrontSide',
  'return {' + method('async compileAsync( scene,') + ',' + method('_renderTransparents( renderList,') + '}'
)(BackSide, DoubleSide, FrontSide)

function renderer(walls, glass, pipeline = () => Promise.resolve()) {
  const each = n => Array.from({ length: n }, (_, id) => ({ id, material: { side: FrontSide } }))
  const opaque = each(walls), transparent = each(glass)
  const transparentDoublePass = transparent.filter(item => item.id % 3 === 0)
  for (const item of transparentDoublePass) item.material.side = DoubleSide
  const list = { opaque, transparent, transparentDoublePass, begin() {}, finish() {} }
  const context = { clippingContext: { updateGlobal() {} } }
  const frame = { renderId: 123, update() {} }
  const sent = []
  const scene = { isScene: true, onBeforeRender() {} }
  const gpu = { ...methods, opaque: true, transparent: true, _renderTarget: null,
    _currentRenderContext: 'previous context', _compilationPromises: null, _currentRenderObjectFunction: 'previous draw',
    _nodes: { nodeFrame: frame }, _renderContexts: { get: () => context }, _renderLists: { get: () => list },
    _background: { update() {} }, projections: 0, _projectObject() { this.projections++ },
    _renderObjectDirect() {},
    _renderObjects(items, camera, current, lights, pass) {
      assert.equal(current, scene)
      for (const item of items) {
        const glass = transparent.includes(item)
        sent.push([glass ? 'glass' : 'wall', item.id, pass ?? 'front', item.material.side])
        this._compilationPromises.push(pipeline())
      }
    },
  }
  const compile = () => gpu.compileAsync(scene, {})
  function restored() {
    assert.equal(gpu.projections, 1)
    assert.equal(frame.renderId, 123)
    assert.equal(gpu._compilationPromises, null)
    assert.equal(gpu._currentRenderContext, 'previous context')
    assert.equal(gpu._currentRenderObjectFunction, 'previous draw')
    assert.equal(gpu._handleObjectFunction, gpu._renderObjectDirect)
    assert.ok(!('prepareDrawList' in gpu))
    for (const { material } of transparentDoublePass) assert.equal(material.side, DoubleSide)
  }
  return { gpu, compile, sent, restored }
}

test('time slices prepare the same surfaces and both passes of glass, with one projection', async t => {
  let time = 0, yields = 0
  t.mock.method(performance, 'now', () => time)
  const before = renderer(127, 53)
  await before.compile()
  const after = renderer(127, 53, () => {
    time += 3.2
    return Promise.resolve()
  })
  const updates = []
  await compileInTurns(after.gpu, after.compile, (...counts) => updates.push(counts), () => {}, async () => { yields++ })
  for (const pass of ['front', 'backSide']) {
    const sent = row => row[2] === pass
    assert.deepEqual(after.sent.filter(sent), before.sent.filter(sent))
  }
  assert.ok(yields > 5)
  assert.deepEqual(updates[0], [0, 180, 0])
  assert.deepEqual(updates.at(-1), [180, 180, 0])
  assert.ok(updates.every(([count, total], i) => total === 180 && count >= (updates[i - 1]?.[0] ?? 0)))
  after.restored()
})

test('driver work is bounded and the final pipeline finishes before compile returns', async () => {
  let active = 0, peak = 0
  const { gpu, compile, restored, sent } = renderer(240, 0, () => {
    active++
    peak = Math.max(active, peak)
    return new Promise(resolve => setImmediate(() => { active--; resolve() }))
  })
  await compileInTurns(gpu, compile, () => {}, () => {})
  assert.equal(sent.length, 240)
  assert.ok(peak <= 48, 'all pipeline creation requests went out together')
  assert.equal(active, 0)
  restored()
})

test('device loss and pipeline errors restore renderer state and remove the temporary hook', async () => {
  for (const lost of [true, false]) {
    const { gpu, compile, restored } = renderer(150, 3, () => lost ? Promise.resolve() : Promise.reject(Error('bad pipeline')))
    const check = () => { if (lost) throw Error('device lost') }
    await assert.rejects(compileInTurns(gpu, compile, () => {}, check), lost ? /device lost/ : /bad pipeline/)
    restored()
  }
})

test('empty and disabled draw lists finish without fake work', async () => {
  for (const opaque of [true, false]) {
    const { gpu, compile, restored, sent } = renderer(1, 8)
    gpu.opaque = opaque
    gpu.transparent = false
    const updates = []
    await compileInTurns(gpu, compile, (...counts) => updates.push(counts), () => {})
    const expected = opaque ? 1 : 0
    assert.equal(sent.length, expected)
    assert.deepEqual(updates.at(-1), [expected, expected, 0])
    restored()
  }
})

test('shader traversal keeps the same children and order without boxing scalar metadata', () => {
  function walker(source) {
    const start = source.indexOf('function* getNodeChildren(')
    assert.ok(start >= 0)
    return new Function('return ' + source.slice(start, source.indexOf('\n}', start) + 2))()
  }
  const original = walker(readFileSync(file, 'utf8')), patched = walker(code)
  const child = { isNode: true }, texture = { toJSON() {} }
  const node = { name: 'street', alpha: .5, enabled: true, empty: null, child, _skip: child,
    list: [1, texture, child], inputs: { child, texture }, callback: Object.assign(() => {}, child) }
  Object.defineProperty(node, 'hidden', { value: child })
  for (const json of [false, true]) assert.deepEqual([...patched(node, json)], [...original(node, json)])
})

test('cached shaders keep live updates and bindings without retaining build traversal data', () => {
  const signature = 'getForRender( renderObject ) {'
  const at = code.lastIndexOf(signature, code.indexOf('nodeBuilderCache.set( cacheKey, nodeBuilderState )'))
  assert.ok(at > 0)
  const source = code.slice(at, code.indexOf('\n\t}\n', at) + 3)
  const nodes = new Function('NodeCache', 'return {' + source + '}')(class NodeCache {})
  const temporary = {}, updates = [{}], bindings = [{}]
  let builds = 0
  const builder = { context: {}, build() {
    builds++
    this.cache = this.globalCache = this.flowsData = temporary
    this.nodes = this.sequentialNodes = [temporary]
    this.hashNodes = { temporary }
    this.flowNodes = { vertex: [temporary] }
    this.updateNodes = updates
    this.bindings = bindings
  } }
  Object.assign(nodes, {
    get: () => ({}), nodeBuilderCache: new Map(), getForRenderCacheKey: () => 1,
    renderer: { getOutputRenderTarget: () => null }, backend: { createNodeBuilder: () => builder },
    getEnvironmentNode() {}, getFogNode() {},
    _createNodeBuilderState(b) {
      assert.equal(b.nodes[0], temporary)
      return { usedTimes: 0, updates: b.updateNodes, bindings: b.bindings }
    },
  })
  const state = nodes.getForRender({})
  assert.equal(nodes.getForRender({}), state)
  assert.equal(builds, 1)
  assert.equal(state.usedTimes, 2)
  assert.equal(state.updates, updates)
  assert.equal(state.bindings, bindings)
  assert.notEqual(builder.cache, temporary)
  assert.equal(builder.cache, builder.globalCache)
  assert.notEqual(builder.flowsData, temporary)
  assert.deepEqual(builder.nodes, [])
  assert.deepEqual(builder.sequentialNodes, [])
  assert.deepEqual(builder.hashNodes, {})
  assert.deepEqual(builder.flowNodes.vertex, [])
})

test('shadow projection still visits casting children of non-casters and VSM receivers', () => {
  const project = new Function('_frustum', '_vector4', 'VSMShadowMap',
    'return {' + method('_projectObject( object,') + '}')({}, { z: 0 }, 3)
  const mesh = castShadow => ({ isMesh: true, material: { visible: true }, layers: { test: () => true },
    children: [], frustumCulled: false, castShadow })
  const parent = mesh(false), child = mesh(true)
  parent.receiveShadow = true
  parent.children.push(child)
  function projected(shadowPass, shadowType) {
    const found = []
    project._currentRenderObjectFunction = { shadowType }
    project._projectObject(parent, {}, 0, { push: object => found.push(object) }, { shadowPass })
    return found
  }
  assert.deepEqual(projected(true, 1), [child])
  assert.deepEqual(projected(true, 3), [parent, child])
  assert.deepEqual(projected(false, 1), [parent, child])
  assert.deepEqual(projected(true, undefined), [parent, child])
})

test('only a nested shadow pass reuses the parent view world matrices', () => {
  const start = code.indexOf('if ( scene.matrixWorldAutoUpdate === true &&')
  assert.ok(start > 0)
  const update = new Function('scene', 'previousRenderContext', code.slice(start, code.indexOf('scene.updateMatrixWorld();', start) + 'scene.updateMatrixWorld();'.length))
  let calls = 0
  const scene = { matrixWorldAutoUpdate: true, overrideMaterial: { isShadowPassMaterial: true }, updateMatrixWorld() { calls++ } }
  const renderer = { _currentRenderObjectFunction: { shadowType: 1 } }
  update.call(renderer, scene, {})
  assert.equal(calls, 0)
  update.call(renderer, scene, null)
  scene.overrideMaterial = null
  update.call(renderer, scene, {})
  assert.equal(calls, 2)
})
