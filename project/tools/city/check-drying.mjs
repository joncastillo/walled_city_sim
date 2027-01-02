import { strict as assert } from 'node:assert'
import { Object3D, Scene, Vector3 } from 'three'

// Use the indexed triangles of the finished batches. The cloth solver can
// subdivide long edges, so check that it will preserve the pick ranges too.
export function checkDrying(Blocks,prefix,draw,rows,material,fine,hang,solver) {
  const out = new Blocks(), seen = new Map()
  const byId = new Map(rows.map(row => [prefix+row.id,row]))
  const a = new Vector3(), b = new Vector3(), c = new Vector3()
  let triangles = 0
  draw(out,undefined,fine)
  const group = out.finish('windows',() => material)
  for (const mesh of group.children) {
    const cloth = mesh.name.includes(' linen/')
    const {index,attributes:{position,normal}} = mesh.geometry
    let start = 0
    for (const [end,id] of mesh.userData.docs) {
      const item = byId.get(id)
      assert(item && end>start,id)
      const flags = seen.get(id) ?? 0, batch = cloth ? 1 : 2
      assert(!(flags & batch),id+' repeats')
      seen.set(id,flags|batch)
      const {at:[x,z],out:[nx,nz],width,depth,y,drop} = item
      let near = Infinity, far = 0, high = -Infinity, low = Infinity
      for (let j=start*3; j<end*3; j++) {
        const v = index.getX(j)
        a.fromBufferAttribute(position,v)
        const d = (a.x-x)*nx+(a.z-z)*nz, u = (a.z-z)*nx-(a.x-x)*nz
        near = Math.min(near,d)
        far = Math.max(far,d)
        high = Math.max(high,a.y)
        low = Math.min(low,a.y)
        assert(Math.abs(u)<=width/2+.065 && d<=depth+.095 && a.y>=y-drop-.045 && a.y<=y+.085,id+' at rest before wind allowance')
        if (!cloth) continue
        assert(b.fromBufferAttribute(normal,v).lengthSq()>.98,id+' normal')
        b.fromBufferAttribute(position,index.getX(j%3===2 ? j-2 : j+1))
        assert(a.distanceTo(b)<(fine ? .16 : .24),id+' cloth edge')
        if (j%3===0) {
          c.fromBufferAttribute(position,index.getX(j+2))
          assert(c.sub(a).cross(b.sub(a)).lengthSq()>1e-16,id+' folded triangle')
        }
      }
      if (cloth) {
        assert(near>.06 && far>depth*.58 && high>=y-.01 && low<=y-.34,id+' garment')
      } else {
        assert(near>=0 && near<.003 && far>=depth-.005 && low<y-.32,id+' brace')
      }
      start = end
    }
    assert.equal(start*3,index.count)
    triangles += start
  }
  assert.equal(seen.size,rows.length)
  for (const [id,flags] of seen) assert.equal(flags,3,id)
  checkWind(group,byId,fine,hang,solver)
  for (const mesh of group.children) mesh.geometry.dispose()
  console.log(fine?'Full':'Low',seen.size,'window drying frames with cloth,',triangles,'triangles')
}

// Run the same solver as the game, without enclosing walls to shelter the
// clothes. Keep the cloth within the clearances used by window_drying.py.
function checkWind(group,byId,fine,hang,{fabricMotion,wind}) {
  const scene = new Scene(), eye = new Object3D(), pinned = new Map()
  scene.add(group)
  hang(group)
  for (const mesh of group.children) if (mesh.userData.fabric) {
    const { index,attributes:{position} } = mesh.geometry
    pinned.set(mesh,{ count:index.count, before:position.array.slice() })
  }
  const force = wind.force, browser = globalThis.window
  try {
    globalThis.window = {}
    const step = fabricMotion(scene,new Object3D(),eye,!fine)
    wind.force = 1
    let time = 0
    for (const [id,row] of byId) {
      const { at:[x,z],out:[nx,nz],y,width,depth } = row
      eye.position.set(x,y,z)
      let moved = false
      for (let frame=0; frame<96; frame++) {
        step(time++/15)
        if (frame%8) continue
        for (const [mesh,{count,before}] of pinned) {
          const {index,attributes:{position}} = mesh.geometry
          assert.equal(index.count,count,id+' picking')
          let start = 0
          for (const [end,name] of mesh.userData.docs) {
            if (name===id) for (let j=start*3; j<end*3; j++) {
              const k = 3*index.getX(j), now = position.array
              const a = now[k]-x, b = now[k+2]-z, d = a*nx+b*nz
              assert(d>.05 && d<=depth+.155 && Math.abs(b*nx-a*nz)<=width/2+.065,id+' sway')
              const shift = Math.hypot(now[k]-before[k],now[k+1]-before[k+1],now[k+2]-before[k+2])
              if (before[k+1]>=y-.07) assert.equal(shift,0,id+' anchor')
              if (shift>.0005) moved = true
            }
            start = end
          }
        }
      }
      assert(moved,id+' still in wind')
    }
  } finally {
    wind.force = force
    if (browser===undefined) delete globalThis.window
    else globalThis.window = browser
  }
}
