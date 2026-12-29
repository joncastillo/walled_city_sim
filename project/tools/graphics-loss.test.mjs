import assert from 'node:assert/strict'
import test, { after } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { BoxGeometry, Mesh, MeshStandardMaterial, PerspectiveCamera, Scene, Vector3 } from 'three'

const server = await createServer({
  root: fileURLToPath(new URL('../../', import.meta.url)), configFile: false, optimizeDeps: { noDiscovery: true },
  appType: 'custom', logLevel: 'error', server: { middlewareMode: true, watch: null, hmr: false }
})
after(() => server.close())
const { shadersReady, readSettings } = await server.ssrLoadModule('/engine/shaders-ready.ts')
const { sendToCard } = await server.ssrLoadModule('/engine/send-all.ts')

function fixture() {
  const scene = new Scene(), camera = new PerspectiveCamera()
  scene.add(new Mesh(new BoxGeometry(), new MeshStandardMaterial()))
  const before = {}, state = { target: before, lost: false, uniforms: 0 }
  const shader = { usedTimes: 1, isReady: () => true, getUniforms: () => state.uniforms++ }
  const renderer = {
    getContext: () => ({ isContextLost: () => state.lost }),
    getRenderTarget: () => state.target,
    setRenderTarget: target => { state.target = target },
    info: { programs: [shader] },
    properties: { get: () => ({ programs: new Map([['test', shader]]) }) },
    compile() {},
  }
  return { renderer, scene, camera, state, before, shader }
}

test('normal shader setup reads uniforms and restores the render target', async () => {
  const { renderer, scene, camera, state, before } = fixture()
  assert.equal(await shadersReady(renderer, scene, camera), 1)
  assert.equal(state.uniforms, 1)
  assert.equal(state.target, before)
})

test('context loss during compilation stops work and leaves the render target intact', async () => {
  const { renderer, scene, camera, state, before } = fixture()
  renderer.compile = () => { state.lost = true }
  await assert.rejects(shadersReady(renderer, scene, camera), /WebGL context lost/)
  assert.equal(state.uniforms, 0)
  assert.equal(state.target, before)
})

test('lost graphics stop shader polling and prevent later uniform reads', async () => {
  const { renderer, scene, camera, state, shader } = fixture()
  shader.isReady = () => false
  await assert.rejects(shadersReady(renderer, scene, camera, null, () => { state.lost = true }), /WebGL context lost/)
  await assert.rejects(readSettings([shader], 0, renderer), /WebGL context lost/)
  assert.equal(state.uniforms, 0)
})

test('even unlimited upload exits on a lost context before touching the scene', async () => {
  const { renderer, scene, state } = fixture()
  state.lost = true
  let draws = 0
  await assert.rejects(sendToCard(renderer, scene, new Vector3(), Infinity, () => draws++), /WebGL context lost/)
  assert.equal(draws, 0)
  assert.equal(scene.userData.nothingHidden, undefined)
})
