// Run from the assigned worktree. Capture only the unchanged baseline or one treatment.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const stage = process.argv[2]
const git = (...args) => execFileSync('git', args, {encoding:'utf8'}).trim()
const branch = git('branch','--show-current')
if (!['A','B','C'].includes(stage)) throw Error('Choose A, B or C')
const root = '.local/reviews/provisions-wood'
const baseline = path.resolve('../control',root,'A')
if (stage === 'A') {
  if (branch !== 'bench/material-control' || git('status','--porcelain') ||
      git('diff','--name-only','ffd2002','--','.',':(exclude)agentic_workflows')) throw Error('Use the clean control')
} else {
  if (!/^bench\/material-(astra|sonnet|fable)$/.test(branch)) throw Error('Use a model worktree')
  if (!fs.existsSync(path.join(baseline,'low.png'))) throw Error('Capture A first')
}
const out = stage === 'A' ? root+'/A' : root+'/'+stage+'/candidate'
if (fs.existsSync(out)) throw Error('Preserve the previous capture. Move it before repeating.')
fs.mkdirSync(out,{recursive:true})
if (stage !== 'A') fs.cpSync(baseline,root+'/'+stage+'/before',{recursive:true})

// Look at the row of cabinets on the north wall from fixed player positions.
const views = {
  walk: [2.19,.82,-.98,.08],
  close: [3.10,.88,0,.12],
  grazing: [2.24,.81,-1.12,.08],
  group: [2.19,.82,-.98,-.30],
  night: [2.19,.82,-.98,-.30],
  mid: [2.19,.82,-.98,-.30],
  low: [2.19,.82,-.98,-.30]
}
const server = await createServer({
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},logLevel:'error',
  plugins:[{
    name:'fixed-shelf-views', enforce:'pre',
    transform(code,id){
      if (!id.replaceAll('\\','/').endsWith('/world/kowloon/starts.ts')) return
      const poses = Object.entries(views).map(([name,[x,z,yaw,pitch]]) =>
        'pilot_'+name+':'+JSON.stringify({x,z,yaw,pitch})+',').join('\n')
      if (!code.includes('export const starts = {')) throw Error('Camera registry changed')
      return code.replace('export const starts = {','export const starts = {\n'+poses)
    }
  }]
})
let browser
try {
  await server.listen()
  browser = await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=d3d11']})
  for (const name of Object.keys(views)){
    const p = await browser.newPage({viewport:{width:2560,height:1440},deviceScaleFactor:1})
    const errors = []
    p.on('pageerror',e=>errors.push(e.message))
    p.on('response',r=>{if(r.status()>=400 && !r.url().endsWith('favicon.ico')) errors.push(r.url())})
    await p.addInitScript(()=>{
      window.requestAnimationFrame = cb => {window.frame=cb; return 1}
    })
    const params = new URLSearchParams({
      start:'pilot_'+name,story:'off',time:name==='night'?'night':'day',
      textures:['mid','low'].includes(name)?name:'high',woodTrial:stage
    })
    await p.goto(server.resolvedUrls.local[0]+'?'+params)
    await p.waitForFunction(()=>window.frame!==undefined,null,{polling:50,timeout:180000})
    await p.evaluate(async()=>{
      await (await import('/materials/scans.ts')).scansReady()
      for(let i=1;i<=46;i++) window.frame(i*50)
    })
    if(errors.length) throw Error(errors.join('\n'))
    await p.screenshot({path:out+'/'+name+'.png'})
    console.log(stage,name)
    await p.close()
  }
} finally {
  await browser?.close()
  await server.close()
}
