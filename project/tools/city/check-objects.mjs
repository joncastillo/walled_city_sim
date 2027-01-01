// Check the registry against the IDs actually attached to triangle ranges in the full-detail game.
import { createServer } from 'vite'
import { fileURLToPath } from 'node:url'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { MeshBasicMaterial } from 'three'
import { cityIds } from '../city-ids.mjs'
import { checkServices } from './check-services.mjs'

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
