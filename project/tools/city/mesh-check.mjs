// Rebuild the actual Three buffers without texture uploads or a second renderer.
import { createServer } from 'vite'
import { owners } from './owners.mjs'
import { surveyProbes, wellProbes } from './probe-sites.mjs'
import { fileURLToPath } from 'node:url'
import { strict as assert } from 'node:assert'
import * as T from 'three'
import { readFileSync,writeFileSync } from 'node:fs'

const root = fileURLToPath(new URL('../../',import.meta.url))
const server = await createServer({root,configFile:false,appType:'custom',logLevel:'silent',
  plugins:[{name:'omit-private-reservation',enforce:'pre',
    resolveId:id => id.includes('/fable-zone/') ? '\0omit-reservation' : null,
    load:id => id === '\0omit-reservation' ? 'export const blocked=[]' : null}],
  server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}})
const load = name => server.ssrLoadModule('/world/kowloon/ground/city/'+name+'.ts')
const read = name => JSON.parse(readFileSync(root+'/world/kowloon/ground/city/data/'+name+'.json'))
try {
  const { Blocks } = await load('surfaces'), { shells } = await load('masonry')
  const { channels } = await load('services')
  const { ground } = await load('street'), { cityAt,cityCeiling } = await load('plan')
  const { gate,northAt,centerAt,firstTurn,lastTurn } = await load('../tung-tau-tsuen/approach/plan')
  const { inAlley } = await load('../kwong-ming/plan')
  const { outsideAt } = await load('../south/walk/plan')
  const mat = new T.MeshBasicMaterial({ side:T.DoubleSide })
  const walls = new Blocks(), floors = new Blocks()
  shells(walls)
  ground(floors)
  channels(floors)
  const buildings = walls.finish('wall',() => mat)
  const slabs = floors.finish('floor',() => mat)
  const all = [...buildings.children,...slabs.children]
  const ids = owners('lane-20261220'), known = new Set(ids.map(n => n.id))
  const seen = new Set()
  for (const mesh of buildings.children) {
    let start = 0
    for (const [end,id,center] of mesh.userData.docs) {
      assert(end > start && known.has(id), 'Missing owner ' + id)
      assert(center.toArray().every(Number.isFinite))
      seen.add(id)
      start = end
    }
    assert.equal(start*3,mesh.geometry.index.count,mesh.name)
  }
  for (const row of ids) if (row.draft && !row.module.endsWith('/street.ts'))
    assert(seen.has(row.id),row.id+' has no faces')
  const count = { batches: all.length, triangles:0,bytes:0,doors:0,probes:0,across:0 }
  for (const m of all) {
    const g=m.geometry, p=g.attributes.position
    assert(p.count>0,m.name)
    assert.equal(g.index.count%3,0,m.name)
    count.triangles+=g.index.count/3
    for (const attr of [g.index,...Object.values(g.attributes)]) {
      count.bytes+=attr.array.byteLength
      assert(attr.array.every(Number.isFinite),m.name)
    }
    for (const i of g.index.array) assert(i<p.count,m.name)
    assert(Number.isFinite(g.boundingSphere.radius))
  }
  function ray(objects,x,y,z,dx,dy,dz,distance) {
    const origin = new T.Vector3(x,y,z), direction = new T.Vector3(dx,dy,dz)
    const hits = new T.Raycaster(origin,direction,0,distance).intersectObjects(objects,false)
    return hits[0]
  }
  // Probe the generated geometry separately from the painted transparency.
  const cases = read('window-units'), doors = read('balcony-doors')
  const fitted = new Set([...cases,...doors].map(row=>row.lot))
  for (const fine of [false,true]) {
    const section = new Blocks()
    shells(section,k=>fitted.has(k),fine)
    const pieces = section.finish('units',()=>mat).children
    const panes = pieces.filter(m=>m.name.startsWith('units facade'))
    const trim = pieces.filter(m=>m.name.startsWith('units thin/'))
    for (const {id,at:[x,z],y,out:[nx,nz],size:[w,h,back,front]} of cases) {
      const covered = (u,v) => ray(panes,x-nz*u+.01*nx,y+v,z+nx*u+.01*nz,-nx,0,-nz,.02)
      assert(!covered(0,0),id+' passes through an uncut pane')
      for (const sign of [-1,1]) {
        assert(!covered(sign*(w/2-.005),sign*(h/2-.005)),id+' has an obstructed corner')
        assert(covered(sign*(w/2+.005),0) && covered(0,sign*(h/2+.005)),id+' has an oversized opening')
        const d = sign*(sign>0 ? back : front)
        assert(ray(trim,x+nx*(d+.06*sign),y,z+nz*(d+.06*sign),-nx*sign,0,-nz*sign,.07),
          id+' is missing an appliance face')
      }
    }
    for (const {id,at:[x,z],out:[nx,nz],y,size:[w,h]} of doors) {
      const hit = (u,v,parts) => ray(parts,x-nz*u+.12*nx,y+v,z+nx*u+.12*nz,-nx,0,-nz,.35)
      for (const side of [-1,1]) {
        const u = side*(w/2-.007)
        // Door bottoms cross the joins between some runs of painted storeys.
        for (const v of [-h/2+.01,-.18,h/2-.01]) {
          assert(!hit(u,v,panes),id+' is still inside the facade')
          assert(hit(side*(w/2+.007),v,panes),id+' has an open jamb')
        }
        for (const v of [-.7,-.16,.34]) {
          const leaf = hit(side*.16,v,trim)
          const own = leaf?.object.userData.docs.find(([end]) => leaf.faceIndex<end)
          assert(own?.[1].endsWith('/'+id),id+' leaf obstructed')
        }
      }
      for (const d of [-.127,-.065,.035]) {
        assert(ray(trim,x+nx*d,y-h/2+.2,z+nz*d,0,-1,0,.22),id+' broken threshold')
      }
    }
    for (const piece of pieces) piece.geometry.dispose()
  }
  count.balconyDoors = doors.length
  count.windowUnits = cases.length
  // Sample the shared end of the new estate against the exact profile
  // of the existing party wall, deck trim and two stair detail levels.
  for (const raised of [true,false]) {
    const end = new Blocks()
    shells(end,k=>k==='mei-tung-house',raised)
    const pieces = end.finish('extension',()=>mat).children
    const face = (y,d) => !!ray(pieces,gate.x-29+.012,y,gate.z-d,-1,0,0,.024)
    assert(!face(1.1,23.4) && !face(4.3,23.1),'Embedded estate cap')
    assert(face(1.1,24.315) && face(2.9,22.802),'Missing shop return')
    assert(!face(6.215,30),'Retained deck trim')
    assert.equal(face(6.231,30),raised)
    assert.equal(face(6.215,34),raised)
    assert(!face(6.233,34),'Retained stair body')
    for (const piece of pieces) piece.geometry.dispose()
  }
  // The leaf turns inward. Probe the fixed right jamb and the open centre
  // separately. The city collision layer still reserves the interior.
  for (const {id,lot,at:[x,z,u,v,w,d,h]} of read('doors')) {
    const dx = -v, dz = u
    const edge = w/2-.022
    const hit = ray(buildings.children,x+u*edge-dx*.05,1,z+v*edge-dz*.05,dx,0,dz,d+.09)
    assert(hit && Math.abs(hit.distance-(.05+d-.022))<.005,id+' jamb')
    assert(!ray(buildings.children,x-dx*.05,1,z-dz*.05,dx,0,dz,.05+d-.01),id+' opening')
    const part = hit.object.userData.docs.find(([end]) => hit.faceIndex < end)
    assert.equal(part[1],'lane-20261220/resident/building/'+lot+'/walls/'+id)
    assert(!cityAt(x+dx*(d+.08),z+dz*(d+.08),0),id)
    assert(cityAt(x-dx*.226,z-dz*.226,.21),id+' has no standing room')
    assert(ray(slabs.children,x-dx*.226,1,z-dz*.226,0,-1,0,1.05),id+' needs a threshold')
    count.doors++
  }
  // Sweep both active traffic lanes through the west curve. A stopped bus
  // cannot be allowed to pin a walker on a pavement or at a street mouth.
  const { trafficLine } = await load('traffic-line')
  const road = read('paths').filter(r => r.id.startsWith('road-to-') ||
    ['tung-tau-footway','tung-tau-tsuen-road','mei-tung-footway'].includes(r.id))
  const ends = road.map(({id,at}) => [id,at.at(-2),at.at(-1)])
  for (const lane of [0,1]) for (const half of [2.34,5.23]) {
    for (let x=gate.x-42.5; x<gate.x-10; x+=.05) {
      const curve = trafficLine(x,lane,half)
      const a = curve?.angle ?? 0
      const z = curve?.z ?? gate.z - (lane ? 7.9 : 10.9)
      for (const [id,u,v] of ends) {
        const du=(u-x)*Math.cos(a)+(v-z)*Math.sin(a)
        const dv=(v-z)*Math.cos(a)-(u-x)*Math.sin(a)
        assert(Math.abs(du)>half+.21 || Math.abs(dv)>(half>3?1.49:1.14),id+' pinned by traffic')
      }
    }
  }
  const holes = [],obstructions = []
  const down = new T.Vector3(0,-1,0)
  const cast = new T.Raycaster(new T.Vector3(),down,0,2)
  for (const {id,at} of read('paths')) {
    let failed=false
    for (let k=2;k<at.length;k+=2) {
      const x=at[k-2], z=at[k-1], dx=at[k]-x, dz=at[k+1]-z
      const length=Math.hypot(dx,dz)
      if (length<.001) continue
      const n=Math.ceil(length/.125)
      for (let j=0;j<=n;j++) {
        const a=x+dx*j/n,b=z+dz*j/n
        assert(!(a>=gate.x+17.20 && a<=gate.x+45.30 && b>=gate.z-24 && b<=gate.z+14),id)
        // Include the full existing 12 m screed and the retained roadside pavement.
        const retained = (b <= firstTurn && b >= lastTurn && Math.abs(a-centerAt(b))<=6)
          || northAt(a,b,0) || inAlley(a,b,0) || outsideAt(a,b,0)
          || (a>=gate.x-29 && a<=gate.x-17.19 && b < gate.z && b > gate.z-22.5)
        cast.ray.origin.set(a,1.45,b)
        const visual = cast.intersectObjects(buildings.children,false)[0]
        if (visual && visual.point.y>.04 && !failed) {
          obstructions.push({id,a,b,name:visual.object.name,y:visual.point.y})
          failed=true
        }
        if (!retained && !cast.intersectObjects(slabs.children,false).length && !holes.some(v => v.id===id)) holes.push({id,a,b})
        count.probes++
      }
      for (const w of [-.2,0,.2]) {
        const hit = ray(buildings.children,x+dz*w/length,1.55,z-dx*w/length,dx/length,0,dz/length,length)
        if (hit && !failed) {
          obstructions.push({id,position:hit.point.toArray(),name:hit.object.name})
          failed=true
        }
        count.across++
      }
    }
  }
  console.log(count,holes.length,'possible gaps,',obstructions.length,'obstructions')
  if (holes.length || obstructions.length) { console.log(holes.slice(0,5),obstructions.slice(0,5)); process.exitCode=1 }
  const report = {count,holes,obstructions}
  if (process.argv[3]) {
    const { takeStep } = await server.ssrLoadModule('/world/kowloon/step.ts')
    const {approaches} = JSON.parse(readFileSync(process.argv[3]))
    const openAt = (x,z,r)=>inAlley(x,z,r)||outsideAt(x,z,r)||northAt(x,z,r)||cityAt(x,z,r)
    report.sites = surveyProbes({probes:approaches,paths:read('paths'),takeStep,cityAt,ceilingAt:cityCeiling,
      openAt,slabs:slabs.children,walls:buildings.children,ray,gate})
    const extras = new Blocks()
    const { lanesides } = await load('yards'), { services } = await load('services')
    lanesides(extras)
    services(extras)
    report.sites.wells = wellProbes({wells:read('yards').filter(r=>r.kind==='well'),paths:read('paths'),
      cityAt,carry:report.sites.carrying.find(c=>c.radius===.45),ray,
      meshes:[...buildings.children,...extras.finish('objects',()=>mat).children]})
  }
  if (process.argv[2]) writeFileSync(process.argv[2],JSON.stringify(report,null,2))
} finally {
  await server.close()
}
