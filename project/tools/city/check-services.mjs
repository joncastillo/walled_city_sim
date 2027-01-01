// Test the linework sent to Three.js, including bends hidden in a 2D plan.
import { strict as assert } from 'node:assert'
import { Line3, Vector3 } from 'three'

function trace(draw, fine) {
  const parts = new Map(), batches = new Map()
  const ignore = () => {}
  draw({at(key) {
    if (!batches.has(key)) {
      const current = []
      const wire = (path,radius) => current.push({path,radius})
      batches.set(key,{
        cap:ignore,side:ignore,label:ignore,ribbon:wire,tube:wire,
        member(a,b,normal,width,depth) {current.push({a,b,normal,width,depth})},
        mark(id) {
          if (!current.length) return
          if (!parts.has(id)) parts.set(id,[])
          parts.get(id).push(...current.splice(0))
        }
      })
    }
    return batches.get(key)
  }},fine)
  return parts
}

const near = new Vector3()
function touches(p, shapes, margin=.001) {
  return shapes.some(({path,radius,a,b,normal,width,depth}) => {
    if (!path) {
      const delta = p.clone().sub(a)
      const up = b.clone().sub(a).normalize()
      return Math.abs(delta.dot(normal)) <= depth/2+margin &&
        Math.abs(delta.dot(up.cross(normal))) <= width/2+margin &&
        p.y>=a.y-margin && p.y<=b.y+margin
    }
    for (let i=1;i<path.length;i++) {
      new Line3(path[i-1],path[i]).closestPointToPoint(p,true,near)
      if (p.distanceTo(near)<=margin+radius) return true
    }
    return false
  })
}

export function checkServices(services,data,fine) {
  const parts = trace(services,fine)
  const runs = data('runs')
  for (const {id,at,y} of runs) {
    const main = parts.get(id)
    for (let j=0;j<at.length;j+=2)
      assert(touches(new Vector3(at[j],y,at[j+1]),main),id+' lost a junction at '+j/2)
  }
  const network = kind => runs.filter(r=>r.kind===kind).flatMap(r=>parts.get(r.id))
  const power = network('power')
  let slots = 0
  for (const {id,serves,at:[x,z],out:[nx,nz]} of data('meters')) {
    const main = parts.get(id.replace('meters','main'))[0].path
    assert(main[0].distanceTo(new Vector3(x+.15*nx,2.86,z+.15*nz))<.001,id+' drop')
    assert(touches(main[0],power),id+' overhead')
    assert(touches(main.at(-1),parts.get(id+'/main-fuse')),id+' main fuse')
    if (id.endsWith('/meters')) assert(parts.has(id+'/stairs'),id+' stair meter')
    for (const [storey,homes] of serves) {
      const bundle = parts.get(id.replace('meters','house-cable')+'/'+storey).filter(p=>p.path)
      assert(touches(bundle[0].path[0],parts.get(id)),id+' outgoing connection '+storey)
      if (!fine) continue
      for (let i=1;i<=homes;i++) {
        const meter = id+'/'+storey+'-'+i
        const box = parts.get(meter.replace('/meters','/fuse-box'))
        assert.equal(box.length,1,meter+' fuse')
        if (!storey) assert(box[0].b.y<2.33,meter+' must clear the slab')
        const middle = box[0].a.clone().lerp(box[0].b,.5)
        assert(touches(middle,bundle,.035),meter+' cable to fuse')
        const tails = parts.get(meter).filter(p=>p.path)
        assert.equal(tails.length,2,meter+' tails')
        for (const {path} of tails) {
          assert(touches(path[0],parts.get(meter).filter(p=>p.a)),meter+' case')
          assert(touches(path.at(-1),parts.get(id).filter(p=>p.path)),meter+' row wire')
        }
        slots++
      }
    }
  }
  console.log(fine?'Full':'Low',runs.length,'service runs,',data('meters').length,'boards,',slots,'individual slots')
}
