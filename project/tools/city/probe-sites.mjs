// Optional site checks on the same floor and shell buffers as mesh-check.mjs.
import {traverse} from './traverse.mjs'
import {strict as assert} from 'node:assert'

// Approach each survey circle along the detour, not the unadjusted ink.
// Record the first and last visible rim as well as clearance to carry a load.
export function wellProbes({wells,paths,cityAt,carry,meshes,ray}) {
  return wells.map(({id,at:[cx,cz],radius}) => {
    assert(!cityAt(cx,cz,0),id+' still walkable inside')
    const routes = paths.map(({id,at}) => {
      const samples = []
      let along = 0
      for (let i=2;i<at.length;i+=2) {
        const ax=at[i-2],az=at[i-1],dx=at[i]-ax,dz=at[i+1]-az
        const length = Math.hypot(dx,dz), n = Math.max(1,Math.ceil(length/.12))
        if (Math.hypot(ax-cx,az-cz)<length+4) for (let j=0;j<=n;j++) {
          const x=ax+j/n*dx,z=az+j/n*dz,distance=Math.hypot(cx-x,cz-z)
          if (distance<4) samples.push({x,z,distance,along:along+length*j/n})
        }
        along += length
      }
      return {id,samples,near:Math.min(...samples.map(s=>s.distance))}
    }).sort((a,b)=>a.near-b.near)
    const {id:route,samples,near} = routes[0]
    const passes = carry.results.filter(p=>p.id===route && p.status==='clear')
    assert(near-radius>=carry.radius && passes.length===2,id+' carrying check failed')
    const visible = []
    for (const {x,z,distance,along} of samples) {
      const u=(cx-x)/distance,v=(cz-z)/distance,run=distance-radius+.07
      const dy=.35-1.55,length=Math.hypot(run,dy)
      const hit=ray(meshes,x,1.55,z,u*run/length,dy/length,v*run/length,length+.06)
      const owner=hit?.object.userData.docs?.find(([end])=>end>hit.faceIndex)?.[1]
      if (owner?.endsWith('/'+id)) visible.push({x,z,along})
    }
    assert(visible.length>1,id+' no approach to rim')
    return {id,route,carryRadius:carry.radius,passes,clearance:near-radius,
      samples:samples.length,visible:visible.length,first:visible[0],last:visible.at(-1)}
  })
}

export function surveyProbes({probes,paths,takeStep,cityAt,ceilingAt,openAt,slabs,walls,ray,gate}) {
  const couldWalk = (rows,test,radius) => {
    const none = {clear:()=>true}
    return traverse({paths:rows,takeStep,openAt:(x,z)=>test(x,z,radius),
      walkingHeight:()=>.006,ceilingAt,drive:none,keeper:none})
  }
  const lines = [], stops = []
  for (const {route,edge,fromXZ,toXZ,clear45cm} of probes) {
    const [a,b]=fromXZ,[c,d]=toXZ
    const id=route+'/'+edge, length=Math.hypot(c-a,d-b),n=Math.ceil(length/.125)
    let firstHole = null, lastHole = null, missing=0
    assert(length>.1 && length<30,id)
    for (let j=0;j<=n;j++) {
      const x=a+(c-a)*j/n,z=b+(d-b)*j/n
      if (x>=gate.x+16.75 && x<=gate.x+45.75 && z>=gate.z-24.45 && z<=gate.z+14.45) throw Error('Reserved')
      if (!ray(slabs,x,1.45,z,0,-1,0,2)) {
        firstHole ??= [x,z]
        lastHole=[x,z]
        missing++
      }
    }
    const blocked = []
    for (const sign of [1,-1]) for (const offset of [-.2,0,.2]) {
      const dx=(c-a)*sign/length,dz=(d-b)*sign/length
      const x=(sign===1?a:c)+dz*offset,z=(sign===1?b:d)-dx*offset
      const hit=ray(walls,x,1.55,z,dx,0,dz,length)
      if (hit) blocked.push({sign,offset,distance:hit.distance,position:hit.point.toArray()})
    }
    lines.push({id,at:[a,b,c,d]})
    stops.push({id,clear45cm,missing,samples:n+1,firstHole,lastHole,blocked,walkableEnd:cityAt(c,d,.21)})
  }
  // The two larger radii model clearance for carrying, not recorded historical load sizes.
  const approaches = [.21,.45].map(radius=>({radius,results:couldWalk(lines,cityAt,radius)}))
  const carrying = [.30,.45].map(radius=>({radius,results:couldWalk(paths,openAt,radius)}))
  return {stops,approaches,carrying}
}
