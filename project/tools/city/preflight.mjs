// Static geometry check. Live tests also use sites, walkingHeight, traffic and the keeper.
import { build } from 'esbuild'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { writeFileSync } from 'node:fs'
import { traverse } from './traverse.mjs'

const project = fileURLToPath(new URL('../../',import.meta.url))
const result = await build({
  stdin:{ contents:`
    export {default as paths} from './world/kowloon/ground/city/data/paths.json'
    export {cityAt,cityCeiling,cityPlace} from './world/kowloon/ground/city/plan'
    export {visits,validVisits} from './world/kowloon/ground/city/visits'
    export {loadDecks} from './world/kowloon/ground/city/roof-plan'
    export {inAlley} from './world/kowloon/ground/kwong-ming/plan'
    export {outsideAt} from './world/kowloon/ground/south/walk/plan'
    export {northAt,gate} from './world/kowloon/ground/tung-tau-tsuen/approach/plan'
    export {takeStep} from './world/kowloon/step'
  `,resolveDir:project,loader:'ts'},
  platform:'node',format:'cjs',bundle:true,write:false,packages:'external',
  plugins:[{name:'omit-private-reservation',setup(builder) {
    builder.onResolve({filter:/\/fable-zone\//},() => ({path:'skip',namespace:'reserve'}))
    builder.onLoad({filter:/.*/,namespace:'reserve'},() => ({contents:'export const blocked=[]'}))
  }}],
})
const mod = { exports:{} }
new Function('require','module','exports',result.outputFiles[0].text)(createRequire(import.meta.url),mod,mod.exports)
const { paths,cityAt,cityCeiling,cityPlace,visits,validVisits,inAlley,outsideAt,northAt,gate,takeStep } = mod.exports
await mod.exports.loadDecks()
const openAt = (x,z,r) => {
  if (x>=gate.x+17.20 && x<=gate.x+45.30 && z>=gate.z-24 && z<=gate.z+14) throw new Error('Reserved')
  return inAlley(x,z,r) || outsideAt(x,z,r) || northAt(x,z,r) || cityAt(x,z,r)
}
const none = { clear:() => true }
const rows = traverse({ paths,takeStep,openAt,drive:none,keeper:none,walkingHeight:() => .006,ceilingAt:cityCeiling })
const blocked = rows.filter(r => r.status !== 'clear')
// Check interiors of street segments. At a junction either street can be closest.
for (const {id,at,street} of paths) {
  if (!street) continue
  for (let i=2;i<at.length;i+=2) {
    const x=(at[i-2]+at[i])/2,z=(at[i-1]+at[i+1])/2
    if (Math.hypot(at[i-2]-at[i],at[i-1]-at[i+1])<.1 || !cityAt(x,z,0)) continue
    const label=cityPlace(x,z)
    if (label!==street) throw Error(id+' expected '+street+' at '+x+','+z+' but got '+label)
  }
}
console.log(rows.length,'directions,',rows.reduce((n,r) => n+r.steps,0),'static steps,',blocked.length,'blocked')
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(rows,null,2))
if (blocked.length) console.log(blocked.slice(0,12))
if (!validVisits()) console.log('Check the survey starting points, including the rooftop')
if (blocked.length || !validVisits()) process.exitCode = 1
