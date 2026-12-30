// Run from project with node tools/motion/eye-light-check.mjs.
import assert from 'node:assert/strict'
import { stage } from './open.mjs'

async function reflections() {
  const { T } = window.stage
  const { eyes } = await import('/components/characters/people/eyes.ts')
  // Render just the iris on black. Suppress ordinary specular highlights so the
  // measured pixels come only from the corneal reflection in the eye shader.
  const renderer = new T.WebGLRenderer()
  const size = 96, pixels = new Uint8Array(size * size * 4)
  const target = new T.WebGLRenderTarget(size, size)
  const camera = new T.OrthographicCamera(-.01,.01,.01,-.01,.1,4)
  camera.position.z = 1
  const scene = new T.Scene()
  const map = new T.DataTexture(new Uint8Array([0,0,0,255]), 1, 1)
  map.needsUpdate = true
  const geometry = new T.PlaneGeometry(.02, .02)
  const uv = geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, .263 + .036 * (uv.getX(i) - .5), .933 + .038 * (uv.getY(i) - .5))
  }
  const surface = new T.Mesh(geometry, eyes(map, 1, true))
  surface.material.specular.set(0)
  surface.material.envMap = null
  const far = new T.PointLight(0x0000ff, 5, 1)
  const lamp = new T.PointLight(0xff4000, 1.8, 4)
  const sky = new T.HemisphereLight(0x99ccff, 0, 0)
  far.position.set(-3,0,1)
  lamp.position.set(.65,.2,1)
  scene.add(surface, far, lamp, sky)
  renderer.setRenderTarget(target)
  function sample() {
    renderer.render(scene, camera)
    renderer.readRenderTargetPixels(target, 0, 0, size, size, pixels)
    let peak = 0, blue = 0, weight = 0, sum = 0
    for (let i = 0; i < size * size; i++) {
      peak = Math.max(peak, pixels[4*i])
      blue = Math.max(blue, pixels[4*i+2])
      weight += pixels[4*i]
      sum += i % size * pixels[4*i]
    }
    return { peak, blue, x: Math.round(sum / Math.max(1, weight)) }
  }
  const right = sample()
  scene.remove(far)
  scene.add(far)
  const reversed = sample()
  lamp.position.x *= -1
  const left = sample()
  lamp.position.z = -1
  const behind = sample()
  sky.intensity = .08
  const shade = sample()
  sky.intensity = 0
  scene.remove(far, lamp)
  const dark = sample()
  target.dispose()
  renderer.dispose()
  return { right, reversed, left, behind, shade, dark }
}

const { page, errors, close } = await stage('?textures=mid', 'mei-stage.html')
try {
  const result = await page.evaluate(reflections)
  console.log(result)
  const { right, reversed, left, behind, shade, dark } = result
  assert.deepEqual(errors, [])
  assert.deepEqual(right, reversed)
  assert.ok(right.peak > 24 && right.blue === 0 && right.x > 53 && left.x < 43)
  assert.equal(behind.peak + dark.peak + dark.blue, 0)
  assert.ok(shade.blue > 0 && shade.blue < right.peak)
} finally {
  await close()
}
