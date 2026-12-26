import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { bringNear, flight, planeAt } from '../world/kowloon/ground/kwong-ming/airliner-flight.ts'

test('The airliner passes close over the roofs and touches nothing', () => {
  const at = planeAt(flight.overheadAt, new T.Vector3())
  // Its wheels hang 6.85 m below its middle. The aerials on Kwong Wing reach 36.6 m.
  assert.ok(at.y - 6.85 > 36.6 + 2)
  assert.ok(at.y - 6.85 < 42)
})

test('Brought nearer, it looks the same and stays in the reach of the camera', () => {
  const eye = new T.Vector3(-2, 1.6, 4), camera = new T.PerspectiveCamera(68, 16 / 9, .035, 70), nose = new T.Vector3(-34, 0, 0)
  camera.position.copy(eye)
  for (let seconds = 0; seconds < 9; seconds += .5) {
    const place = planeAt(seconds, new T.Vector3()), really = place.clone().add(nose)
    camera.lookAt(place)
    camera.updateMatrixWorld()
    const size = bringNear(place, eye), shown = place.clone().addScaledVector(nose, size)
    assert.ok(shown.distanceTo(eye) < 70 && size <= 1)
    const a = really.project(camera), b = shown.project(camera)
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 1e-6)
  }
})
