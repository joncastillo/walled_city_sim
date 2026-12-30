import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { inflateSync } from 'node:zlib'
import * as T from 'three'
import { png, study, triangles } from './geometry.mjs'

function camera() {
  const c = new T.OrthographicCamera(-2,2,2,-2,.1,50)
  c.position.z=10
  return c
}

test('nearest visible face owns the pixel and backs do not occlude it', () => {
  const root = new T.Group()
  for (let k=0;k<4;k++) {
    const plane = new T.Mesh(new T.PlaneGeometry(k===0 ? 3 : 1, 2))
    plane.name = 'level'+k
    plane.position.z = k
    if (k===2) plane.rotation.y = Math.PI
    if (k===3) plane.visible = false
    root.add(plane)
  }
  const data = triangles(root,mesh=>({id:mesh.name,color:0x989798}))
  assert.equal(data.faces.length,6)
  const {pixels,owners} = study(data,camera(),camera(),64,64,{shadowSize:64})
  assert.equal(data.faces[owners[32*64+32]].id,'level1')
  assert.equal(data.faces[owners[32*64+12]].id,'level0')
  assert.equal(owners[0],-1)
  assert.deepEqual([...pixels.slice(0,3)],[222,228,226])
  assert.throws(()=>study(data,new T.PerspectiveCamera(),camera(),4,4),/orthographic/)
})

test('diagnostic PNG stores the visible RGB and orientation', () => {
  const pixels = [255,127,0, 0,127,255]
  const image = png(1,2,Uint8Array.from(pixels))
  assert.equal(image.toString('ascii',1,4),'PNG')
  assert.equal(image.readUInt32BE(16),1)
  assert.equal(image.readUInt32BE(20),2)
  const i = image.indexOf('IDAT')
  assert.deepEqual([...inflateSync(image.subarray(i+4,i+4+image.readUInt32BE(i-4)))],
    [0,255,127,0,0,0,127,255])
  assert.throws(()=>png(2,2,Uint8Array.from(pixels)),/RGB/)
})
