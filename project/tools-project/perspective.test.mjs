import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, PerspectiveCamera } from 'three'
import { eyeView, walkingView } from '../apps-project/perspective.ts'

test('eye view stays above the feet and clears low ceilings without moving Mei', () => {
  const player = new Group(), camera = new PerspectiveCamera()
  player.position.set(3, 2.88, -1)
  eyeView(camera, player, 2.8, .4, 1.1)
  assert.deepEqual(camera.position.toArray(), [3,4,-1])
  assert.deepEqual(camera.rotation.toArray(), [-1.1,.4,0,'YXZ'])
  assert.equal(player.visible, false)
  eyeView(camera, player, 2.88, .2, 0, 4)
  assert.equal(camera.position.y, 3.88)
  assert.deepEqual(player.position.toArray(), [3,2.88,-1])
})

test('camera choice persists, direct links take priority and studies keep their default', () => {
  const menu = {hidden:true}
  let saved
  Object.assign(globalThis, {
    document: {querySelector: selector => selector === '#camera-view' ? menu : null},
    window: {addEventListener() {}},
    location: {href:'https://example.org/?safe=1',search:'?safe=1'},
    history: {replaceState(_,__,url) { location.href = url.href }},
    localStorage: {getItem:()=>saved,setItem:(_,value)=>{saved=value}},
  })
  const first = walkingView()
  assert.equal(first(),false)
  assert.equal(menu.hidden,false)
  menu.value = 'first'
  menu.onchange()
  assert.equal(first(),true)
  assert.equal(location.href,'https://example.org/?safe=1&camera=first')
  assert.equal(walkingView()(),true)
  location.search = '?camera=third'
  assert.equal(walkingView()(),false)
  location.search = '?studyCapture'
  assert.equal(walkingView()(),false)
  location.search = '?camera=first'
  assert.equal(walkingView()(),true)
})
