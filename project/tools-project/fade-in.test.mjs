import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { canHide, fadeIn } from '../../engine/fade-in.ts'

const box = (...size) => new T.Mesh(new T.BoxGeometry(...size), new T.MeshStandardMaterial())

test('a wall is never see-through while it arrives', () => {
  const wall = box(3, 2.5, .1), own = wall.onBeforeRender
  fadeIn(wall)
  assert.equal(wall.onBeforeRender, own)
  const scaled = box(1, 1, 1)
  scaled.scale.set(.1, 3, 2)
  assert.ok(canHide(scaled))
})

test('small and thin things fade in', () => {
  for (const one of [box(.3, .3, .3), box(.5, 1.7, .4), box(.1, 4, .1)]) {
    const own = one.onBeforeRender
    fadeIn(one)
    assert.notEqual(one.onBeforeRender, own)
  }
})
