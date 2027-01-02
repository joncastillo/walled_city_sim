// Replay both approaches and every transfer between a pair of roof slabs.
import { strict as assert } from 'node:assert'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const city = fileURLToPath(new URL('../../world/kowloon/ground/city/',import.meta.url))
const result = await build({
  stdin:{contents:`
    export * from './roof-plan'
    export * from './roof-path'
    export * from './roof-view'
    export { default as routes } from './data/roof-walk.json'
    export { default as settings } from './data/settings.json'
  `,resolveDir:city,loader:'ts'}, platform:'node',format:'cjs',bundle:true,write:false,packages:'external'
})
const mod = { exports:{} }
new Function('require','module','exports',result.outputFiles[0].text)(createRequire(import.meta.url),mod,mod.exports)
const {installDecks,routes,settings,nearestCrossing,onDeck,roofAt,crossingPath} = mod.exports
installDecks(routes)
const start = settings.roofStart
assert.equal(roofAt(start.x,start.z,start.y).lot,start.lot)
assert.equal(roofAt(start.x,start.z,0),undefined)
assert.equal(onDeck(start,start.x+50,start.z,start.lot),false)
const first = nearestCrossing(start)
assert.equal(first?.way.kind,'ladder','Mei must start in reach of a clear ladder')
const upper = first.here, lower = first.there
const {roofViewClear} = mod.exports
const reverse = crossingPath(lower,0,{way:first.way,end:0,here:lower,there:upper})
const yaw = reverse.sample(reverse.total).front+.34
for (let t=.06; t<2.65; t+=.06) {
  assert(roofViewClear(upper.x+t*Math.sin(yaw),upper.z+t*Math.cos(yaw),upper.y),'camera pulled in over open air')
}
assert(!onDeck(upper,upper.x+2*Math.sin(yaw),upper.z+2*Math.cos(yaw),first.way.lots[1]))
assert(Array.from({length:32},(_,i) => i*.06).some(t =>
  !roofViewClear(lower.x-t*Math.sin(yaw),lower.z-t*Math.cos(yaw),lower.y)),'camera passes through upper wall')
let ladders=0
for (const way of routes.links) {
  if (way.kind==='ladder') ladders++
  for (const end of [0,1]) {
    const foot = i => ({ x:way.at[2*i], z:way.at[2*i+1], y:way.y[i]+.006 })
    const here = foot(end), there = foot(1-end)
    assert.equal(roofAt(here.x,here.z,here.y)?.lot,way.lots[end],way.id)
    assert.equal(nearestCrossing(here)?.way.id,way.id,way.id)
    const path = crossingPath(here,0,{way,end,here,there})
    let previous = path.sample(0).point.clone()
    for (let frame=1;frame<=Math.ceil(path.total*30);frame++) {
      const step = path.sample(frame/30)
      assert.ok(Number.isFinite(step.yaw) && step.weight>=0 && step.weight<=1)
      assert.ok(previous.distanceTo(step.point)<.14,way.id+' jumped')
      previous.copy(step.point)
    }
    assert.ok(path.sample(path.total).done)
    assert.ok(previous.distanceTo(there)<1e-5)
  }
}
assert.ok(ladders>0)
console.log(routes.decks.length,'decks,',ladders,'ladders,',routes.links.length*2,'clear transfers')
