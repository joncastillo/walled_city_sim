import assert from 'node:assert/strict'
import * as T from 'three'
import { createServer } from 'vite'

const vite = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, watch: null } })
try {
  const { suspend, fabricMotion } = await vite.ssrLoadModule('../engine/cloth.ts')
  globalThis.window = {}
  for (const low of [true, false]) {
    const scene = new T.Scene(), player = new T.Group()
    const cloth = new T.Mesh(new T.PlaneGeometry(.5, 1, 4, 4).translate(0, -.5, 0))
    cloth.position.set(1, 2, 0)
    cloth.rotation.y = Math.PI / 2
    scene.add(cloth, player)
    suspend(cloth, .5, 1)
    const step = fabricMotion(scene, player, player, low)
    const p = cloth.geometry.attributes.position
    // The middle of the hem as modelled; refining adds points after it.
    const hem = () => p.getZ(22)
    const run = t => {
      step(t)
      assert.equal(p.getZ(0), 0)
      assert.equal(p.getY(0), 0)
      assert.ok(Number.isFinite(hem()))
    }
    run(0)
    run(.3)
    assert.ok(Math.abs(hem()) > .0001)
    player.position.x = 1.06
    for (let t = .4; t < 1; t += .05) run(t)
    assert.ok(hem() < -.13)
    // No point of the cloth below the rail's reach is left inside the body.
    cloth.updateMatrixWorld()
    const v = new T.Vector3()
    for (let i = 0; i < cloth.geometry.attributes.position.count; i++) {
      v.fromBufferAttribute(cloth.geometry.attributes.position, i).applyMatrix4(cloth.matrixWorld)
      if (v.y < 1.3) assert.ok(Math.hypot(v.x - 1.06, v.z) > .165, 'cloth inside the body at ' + v.toArray())
    }
    player.position.x = .94
    run(1.1)
    assert.ok(hem() < -.13)
    player.position.y = 3
    for (let t = 1.2; t < 3; t += .05) run(t)
    // Back to rest, but for what a gust stirs.
    assert.ok(Math.abs(hem()) < .1)
    player.position.x = 30
    const previous = hem()
    run(4)
    assert.equal(hem(), previous)
  }
  console.log('Hangers stay fixed. Breeze, contact, recovery, distance and floor checks passed.')
} finally {
  await vite.close()
}
