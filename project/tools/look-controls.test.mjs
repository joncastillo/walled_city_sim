import assert from 'node:assert/strict'
import test from 'node:test'
import {controls} from '../../apps/controls.ts'

test('look uses doubled drag and turn rates without increasing walking speed',()=>{
  const handlers = {}
  globalThis.window = {addEventListener:(name, fn)=>{handlers[name]=fn}}
  globalThis.document = {querySelector:()=>({})}
  const canvas = {hasAttribute:()=>false, setPointerCapture(){}, hasPointerCapture:()=>true}
  const sample = controls(canvas,0,0)
  canvas.onpointerdown({pointerId:2,clientX:20,clientY:55})
  canvas.onpointermove({pointerId:2,clientX:70,clientY:35,movementX:0,movementY:0})
  for(let i=0;i<30;i++) sample(.05)
  assert.ok(Math.abs(sample(.05).yaw+.6)<1e-6)
  assert.ok(Math.abs(sample(.05).pitch+.16)<1e-6)
  handlers.keydown({code:'KeyQ'})
  handlers.keydown({code:'KeyW'})
  for(let i=0;i<10;i++) sample(.05)
  handlers.keyup({code:'KeyQ'})
  for(let i=0;i<30;i++) sample(.05)
  const {yaw,direction,running} = sample(.05)
  assert.ok(Math.abs(yaw-1.25)<1e-6)
  assert.ok(Math.abs(direction.length()-1)<1e-6)
  assert.equal(running,false)
})
