import { existsSync, readFileSync, readdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const observations = 'game/stories/observations'
for (const file of readdirSync(observations+'/objects').filter(name=>name.endsWith('.json'))) {
  const script = JSON.parse(readFileSync(observations+'/objects/'+file,'utf8'))
  assert.equal(script.with+'.json',file)
  assert.ok(script.description.trim(),file)
  for (const pool of [script.dialogue_first_seen,script.dialogue_already_seen]) {
    assert.ok(Array.isArray(pool) && pool.length,file)
    for (const index of pool) {
      const line = script.lines[index]
      assert.ok(Number.isInteger(index) && line?.expression.trim(),file)
      for (const language of ['en','yue','tl']) {
        const clip = observations+'/voices/'+script.with+'-'+index+'-'+language+'.mp3'
        assert.ok(line[language]?.trim() && existsSync(clip),clip)
      }
    }
  }
}

const server = await createServer({ optimizeDeps:{noDiscovery:true}, server: { middlewareMode:true, hmr:false, watch:null }, logLevel:'error' })
try {
  const { knocks } = await server.ssrLoadModule('/game/stories/knocks/story.ts')
  const { trace } = await server.ssrLoadModule('/game/stories/knocks/circuit.ts')
  const episode = knocks()
  const touch = id => episode.dispatch({type:'touch',id})
  const enter = place => episode.dispatch({type:'enter',place})
  const letter = id => touch('can-'+id)
  const turn = tile => episode.dispatch({type:'rotate',tile})
  assert.equal(touch('board'),undefined)
  assert.equal(turn(3),undefined)
  assert.equal(enter('standpipe'),undefined)
  touch('tap')
  episode.dispatch({type:'supplies'})
  assert.equal(enter('standpipe')?.thought,'echoes')
  assert.equal(enter('standpipe'),undefined)
  assert.equal(episode.coding,true)
  letter('A')
  letter('B')
  assert.match(episode.objective,/1\/4/)
  touch('tap')
  assert.equal(episode.coding,false)
  touch('tap')
  for (const id of 'CACCB') letter(id)
  assert.equal(letter('A')?.thought,'reply')
  assert.equal(episode.tuning,true)
  assert.equal(touch('board')?.inspect,true)
  assert.equal(trace(episode.tiles).lit,false)
  turn(3)
  turn(0)
  assert.equal(episode.complete,false)
  assert.equal(turn(5)?.picture,true)
  assert.equal(trace(episode.tiles).lit,true)
  assert.equal(episode.complete,true)
  assert.equal(turn(5),undefined)
  assert.equal(enter('home')?.thought,'quiet')
  assert.equal(knocks().complete,false)
  console.log('Story triggers, loop recovery and circuit continuity passed.')
} finally {
  await server.close()
}
