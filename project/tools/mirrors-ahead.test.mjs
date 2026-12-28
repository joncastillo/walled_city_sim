import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { drawAhead, mirrorsAhead } from '../../engine/mirrors-ahead.ts'

function room() {
  const scene = new T.Scene(), player = new T.PerspectiveCamera(), told = []
  const mirror = new T.Mesh(new T.PlaneGeometry(), new T.MeshBasicMaterial()), glassCamera = new T.PerspectiveCamera()
  scene.add(mirror)
  // As Reflector does: the reflection is a view of its own, drawn from the mirror's step.
  mirror.onBeforeRender = (renderer, from, camera, geometry, material) => {
    assert.ok(material === mirror.material && !from.matrixWorldAutoUpdate)
    told.push('reflection')
    from.onBeforeRender(renderer, from, glassCamera)
  }
  drawAhead(mirror)
  drawAhead(mirror)
  mirrorsAhead(scene)
  const view = (shows = true) => {
    told.length = 0
    scene.onBeforeRender(null, scene, player)
    told.push('view')
    if (shows) mirror.onBeforeRender(null, scene, player, mirror.geometry, mirror.material, null)
    return told.join(' ')
  }
  return { scene, mirror, view }
}

test('A mirror is drawn once for each view, and from its second view on ahead of it', () => {
  const { scene, view } = room()
  assert.equal(view(), 'view reflection')
  assert.equal(view(), 'reflection view')
  assert.equal(view(), 'reflection view')
  assert.equal(scene.matrixWorldAutoUpdate, true)
})

test('A mirror that leaves the view stops, and shows no old picture when it comes back', () => {
  const { view } = room()
  view()
  assert.equal(view(false), 'reflection view')
  assert.equal(view(false), 'view')
  assert.equal(view(), 'view reflection')
  // Drawn ahead for a view that did not show it: the next view may not use that picture.
  view(false)
  assert.equal(view(), 'view reflection')
})

test('A mirror that was taken away or switched off is not drawn ahead', () => {
  const { scene, mirror, view } = room()
  view()
  mirror.visible = false
  assert.equal(view(false), 'view')
  mirror.visible = true
  view()
  scene.remove(mirror)
  assert.equal(view(false), 'view')
})
