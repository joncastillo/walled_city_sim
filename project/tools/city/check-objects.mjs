// Check the registry against the IDs actually attached to triangle ranges in the full-detail game.
import { createServer } from 'vite'
import { fileURLToPath } from 'node:url'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { MeshBasicMaterial } from 'three'
import { cityIds } from './city-ids.mjs'
import { checkServices } from './check-services.mjs'
import { checkDrying } from './check-drying.mjs'

const root = fileURLToPath(new URL('../../',import.meta.url))
const server = await createServer({root,configFile:false,appType:'custom',logLevel:'silent',
  server:{ middlewareMode:true,hmr:false,watch:null },optimizeDeps:{noDiscovery:true}})
const load = name => server.ssrLoadModule('/world/kowloon/ground/city/'+name+'.ts')
const read = path => JSON.parse(readFileSync(root+'/world/kowloon/'+path+'.json','utf8'))
const expected = cityIds(name => read('ground/city/data/'+name))
const recorded = new Set(Object.values(read('survey/city/objects').objects).flat())
const compare = (seen,group) => {
  const missing = [...expected].filter(id => !seen.has(id))
  const extra = [...seen].filter(id => !expected.has(id))
  if (!missing.length && !extra.length) return
  for (const [which,list] of [['missing',missing],['extra',extra]]) {
    const types = new Map()
    for (const id of list) {
      const key = id.replace(/^building\/[^/]+\//,'').replace(/[-/]\d+.*$/,'')
      types.set(key,(types.get(key) ?? 0)+1)
    }
    console.error(group,which,list.length,[...types].slice(0,14),list.slice(0,3))
  }
  process.exitCode = 1
}

try {
  const { services } = await load('services')
  for (const fine of [false,true]) checkServices(services,name => read('ground/city/data/'+name),fine)
  const { Blocks,surveyId } = await load('surfaces')
  const mat = new MeshBasicMaterial()
  const { windowDrying,hangWindowWash } = await load('window-drying')
  const cloth = await server.ssrLoadModule('../engine/cloth.ts')
  const drying = read('ground/city/data/window-drying')
  for (const fine of [false,true]) checkDrying(Blocks,surveyId,windowDrying,drying,mat,fine,hangWindowWash,cloth)
  const { windowUnits } = await load('window-units')
  const units = new Map(read('ground/city/data/window-units').map(row => [surveyId+row.id,row]))
  for (const fine of [false,true]) {
    const batch = new Blocks(), fitted = new Set()
    windowUnits(batch,undefined,fine)
    let count = 0
    for (const mesh of batch.finish('units',() => mat).children) {
      const { index,attributes:{position} } = mesh.geometry
      let start = 0
      for (const [end,id] of mesh.userData.docs) {
        assert(units.has(id) && !fitted.has(id),id)
        fitted.add(id)
        const { at:[x,z],out:[nx,nz],size:[,h,outside,inside],y } = units.get(id)
        let low = 0, high = 0, lead = false, plate = false, brace = false
        for (let j=start*3; j<end*3; j++) {
          const v = index.getX(j)
          const depth = (position.getX(v)-x)*nx+(position.getZ(v)-z)*nz
          // Below the seal, the steel braces are outside. The lead and
          // the plate sit behind the sill in the reserved indoor volume.
          const drop = y-position.getY(v)
          if (drop>h/2+.025) {
            const u = (position.getZ(v)-z)*nx-(position.getX(v)-x)*nz
            assert(drop<=.61 && Math.abs(u)<.37,id+' under-sill clearance')
            if (depth>0) {
              assert(depth>=.001,id+' outside anchor')
              brace ||= drop>.46 && depth>.05
            } else {
              assert(depth<-.001 && depth>=-inside-.05,id+' indoor connection')
              lead ||= drop>.54 && depth<-.09
              plate ||= drop>.41 && depth>-.004
            }
          }
          low = Math.min(low,depth)
          high = Math.max(high,depth)
        }
        assert(lead && plate && brace,id+' power lead, plate and support')
        assert(low<=-inside && high>=outside && low>=-inside-.05 && high<=outside+.05,id+' faces')
        start = end
      }
      count += start
      mesh.geometry.dispose()
    }
    assert.equal(fitted.size,units.size)
    console.log(fine?'Full':'Low',fitted.size,'two-sided window units,',count,'triangles')
  }
  const seen = new Set()
  let triangles = 0
  for (const [file,draw] of [['masonry','shells'],['street','ground'],['compound','yamen'],['greenery','plants'],
    ['yards','lanesides'],['services','services'],['rooftops','rooftops'],['roof-life','roofLife']]) {
    const blocks = new Blocks()
    ;(await load(file))[draw](blocks)
    for (const mesh of blocks.finish(draw,() => mat).children) {
      let previous = 0
      for (const [end,id,center] of mesh.userData.docs ?? []) {
        assert(end>previous && id.startsWith(surveyId) && center.toArray().every(Number.isFinite),id)
        previous = end
        seen.add(id.slice(surveyId.length))
      }
      assert.equal(previous*3,mesh.geometry.index.count,mesh.name+' has unassigned faces')
      triangles += previous
      mesh.geometry.dispose()
    }
  }
  // This standalone tap uses painted canvas textures outside the mesh batches.
  const id = (await load('street')).postId
  assert(id.startsWith(surveyId))
  seen.add(id.slice(surveyId.length))
  compare(seen,'Full detail')
  compare(recorded,'Saved registry')
  console.log(seen.size,'rendered objects,',recorded.size,'registered,',triangles,'batched triangles')
  mat.dispose()
} finally {
  await server.close()
}
