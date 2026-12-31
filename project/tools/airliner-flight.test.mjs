import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { bringNear, flight, planeAt } from '../world/kowloon/ground/kwong-ming/airliner-flight.ts'

test('The airliner stays well above the roofs for as long as it is seen', () => {
  // Its wheels hang 6.85 m below its middle. The tallest aerials reach about 43 m.
  for (let x = -330; x <= 330; x += 10) {
    const at = planeAt(flight.overheadAt - (x - flight.x) / flight.speed, new T.Vector3())
    assert.ok(at.y - 6.85 > 43 + 15, `${x}: ${at.y}`)
  }
})

for (const far of [30, 50, 70, 100]) test(`Brought nearer, it looks the same and stays in a ${far} m view`, () => {
  const eye = new T.Vector3(-2, 1.6, 4), camera = new T.PerspectiveCamera(68, 16 / 9, .035, far), nose = new T.Vector3(-34, 0, 0)
  camera.position.copy(eye)
  for (let seconds = 0; seconds < 9; seconds += .5) {
    const place = planeAt(seconds, new T.Vector3()), really = place.clone().add(nose)
    camera.lookAt(place)
    camera.updateMatrixWorld()
    const size = bringNear(place, eye, far), shown = place.clone().addScaledVector(nose, size)
    assert.ok(shown.distanceTo(eye) < far && size <= 1)
    const a = really.project(camera), b = shown.project(camera)
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 1e-6)
  }
})
