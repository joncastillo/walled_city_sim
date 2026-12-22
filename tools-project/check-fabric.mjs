import assert from 'node:assert/strict'
import * as T from 'three'
import { createServer } from 'vite'

const vite = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, watch: null } })
try {
  const { suspend, fabricMotion } = await vite.ssrLoadModule('/components/household/clothesline/motion.ts')
  for (const low of [true, false]) {
    const scene = new T.Scene(), player = new T.Group()
    const cloth = new T.Mesh(new T.PlaneGeometry(.5, 1, 4, 4).translate(0, -.5, 0))
    cloth.position.set(1, 2, 0)
    cloth.rotation.y = Math.PI / 2
    scene.add(cloth, player)
    suspend(cloth, .5, 1)
    const step = fabricMotion(scene, player, low)
    const p = cloth.geometry.attributes.position
    const hem = () => p.getZ(p.count - 1)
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
    player.position.x = .94
    run(1.1)
    assert.ok(hem() < -.13)
    player.position.y = 3
    for (let t = 1.2; t < 3; t += .05) run(t)
    assert.ok(Math.abs(hem()) < .06)
    player.position.x = 30
    const previous = hem()
    run(4)
    assert.equal(hem(), previous)
  }
  console.log('Hangers stay fixed. Breeze, contact, recovery, distance and floor checks passed.')
} finally {
  await vite.close()
}
