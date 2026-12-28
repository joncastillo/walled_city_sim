// Run from a trial checkout. One process owns the GPU until its captures finish.
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const wrinkles = process.argv.includes('--wrinkles')
const acting = wrinkles || process.argv.includes('--acting')
const modes = process.argv.slice(2).filter(arg => arg !== '--acting' && arg !== '--wrinkles')
if (!modes.length || modes.some(m => !/^[ABCDE]$/.test(m))) throw Error('Supply A or B C D E')
if(wrinkles && modes.some(m => m!=='A' && m!=='E')) throw Error('The wrinkle comparison uses A and E')
const root = wrinkles ? '.local/face-captures/relief' : acting ? '.local/face-captures/acting' : '.local/face-captures/02'
const voice = 'game/stories/prologue/voices/keeper-0-en.mp3'
const server = await createServer({
  optimizeDeps:{noDiscovery:true,include:['three','three/addons/loaders/GLTFLoader.js']},cacheDir:'.local/face-vite', logLevel:'error',
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{
    name:'keeper-preview',
    resolveId(id){ if(id==='/face-three.js') return id },
    load(id){ if(id==='/face-three.js') return "export * from 'three'" },
    configureServer(server) {
      server.middlewares.use('/face-test.html', async (_,res) => {
        res.setHeader('Content-Type','text/html')
        res.end(await server.transformIndexHtml('/face-test.html','<link rel="icon" href="data:,"><select id="textures"><option value="auto">Auto</option></select><div id="startup"></div><canvas></canvas>'))
      })
    }
  }]
})
let browser
try {
  await server.listen()
  browser = await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=d3d11']})
  for(const mode of modes) {
    const out = path.join(root,mode)
    if (fs.existsSync(out)) throw Error('Keep the earlier output at '+out)
    fs.mkdirSync(out,{recursive:true})
    for(const tier of ['high','mid','low']){
      const page = await browser.newPage()
      const errors = []
      page.on('pageerror',e=>errors.push(e.message))
      page.on('console',m=>{if(m.type()==='error') errors.push(m.text())})
      page.on('response',r=>{if(r.status()>=400) errors.push(r.url())})
      await page.goto(server.resolvedUrls.local[0]+'face-test.html?textures='+tier+(wrinkles && mode==='E'?'':'&wrinkles=off'))
      const stats = await page.evaluate(async ({mode,tier,acting,wrinkles})=>{
        const T=await import('/face-three.js')
        const quality=await import('/shared-engine/quality.ts')
        const {loadPeople,person}=await import('/components/characters/people/index.ts')
        const {fitTextures}=await import('/engine/phone-textures.ts')
        const {default:lines}=await import('/game/stories/prologue/voices/timing.json')
        const {default:script}=await import('/game/stories/prologue/lines.json')
        const directions=script.find(scene=>scene.with==='keeper').lines
        const canvas=document.querySelector('canvas')
        const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true})
        renderer.setSize(2560,1440)
        const ready=quality.configureTextures(renderer.getContext())
        if(quality.tier!==tier) throw Error('Quality fallback')
        await loadPeople()
        const actor=person('keeper')
        let skin
        actor.model.traverse(o=>{
          if(o.material?.isMeshPhysicalMaterial && o.material.specularIntensity===.22) skin=o.material
        })
        if(!skin) throw Error('Head material missing')
        const colour=skin.map, normal=skin.normalMap
        if(!wrinkles && mode!=='A'){
          const trial=await import('/components/characters/people/skin-trial.ts')
          await trial.applySkin(skin,mode,tier==='low')
          if(skin.map!==colour) throw Error('Changed face painting')
        }
        const scene=new T.Scene()
        scene.background=new T.Color('#283132')
        const camera=new T.PerspectiveCamera(29,16/9,.02,15)
        const sky=new T.HemisphereLight(0xffeedc,0xcdcab9,1.5)
        const key=new T.DirectionalLight(0xffe3ca,1.8)
        key.position.set(2,3,-2)
        scene.add(actor.model,sky,key)
        if(tier!=='high') fitTextures(scene,tier==='low'?512:1024)
        const focus = new T.Vector3(0,1.53,-.06)
        function draw(angle=0,distance=.72) {
          camera.position.copy(focus).add(new T.Vector3(Math.sin(angle)*distance,.015,-Math.cos(angle)*distance))
          camera.lookAt(focus)
          renderer.render(scene,camera)
        }
        const blink=(2.5*Math.PI-6)/1.49
        window.pose=(view,language='en')=>{
          actor.hush()
          if(wrinkles) skin.normalScale.setScalar(view==='flat'?0:1)
          key.position.set(view==='left'?-3:3,view==='left'||view==='right'?1:3,-2)
          if(!wrinkles) key.position.set(2,3,-2)
          const night=view==='night'
          key.color.set(night?0xffb16d:0xffe3ca)
          key.intensity=night?.95:1.8
          sky.intensity=night?.35:1.5
          const line=directions.findIndex(line=>line.expression===view)
          if(acting && line>=0){
            const t=lines['keeper-'+line+'-en']
            actor.say(t.cues,()=>.8,view)
          }
          if(view==='speech'){
            const t=lines['keeper-0-'+language]
            actor.say(t.cues,()=>t.cues.find(c=>c[1]==='pp')[0],acting ? directions[0].expression : '')
          }
          actor.update(view==='blink'?blink:0,2,view==='emotion'?.85:0)
          if(view==='macro'||view==='flat') return draw(.24,.345)
          draw(view==='profile'?1.52:view==='threequarter'?.70:0,view==='walk'?2.35:.72)
        }
        window.animateFace=(frame)=>{
          const time=frame/20
          if(frame===0){
            renderer.setSize(960,540)
            window.pose('front')
          }
          if(frame===10) actor.say(lines['keeper-0-en'].cues,()=>window.speechTime,acting ? directions[0].expression : '')
          window.speechTime=time-.5
          if(frame===101) actor.hush()
          actor.update(time,.05,frame>105?.45:0)
          if(wrinkles) key.position.set(3.5*Math.sin(time*Math.PI/3),1.3,-2)
          draw(wrinkles ? 0 : .7*Math.sin(time*Math.PI/3), wrinkles ? .58 : .72)
        }
        window.pose('front')
        ready()
        return {tier,normalChanged:skin.normalMap!==normal,roughness:skin.roughness,roughnessMap:!!skin.roughnessMap}
      },{mode,tier,acting,wrinkles})
      console.log(mode,stats)
      async function save(name,frame){
        const data=await page.evaluate(({name,frame})=>{
          if(frame===undefined) window.pose(name.startsWith('speech')?'speech':name.replace(/-low$/,''),name.split('-')[1])
          else window.animateFace(frame)
          return document.querySelector('canvas').toDataURL(frame===undefined?'image/png':'image/jpeg',.94).split(',')[1]
        },{name,frame})
        if(errors.length)throw Error(errors.join('\n').slice(-2000))
        fs.writeFileSync(path.join(out,name+(frame===undefined?'.png':'.jpg')),Buffer.from(data,'base64'))
      }
      if(acting && tier!=='mid') {
        for(const expression of ['somber','concerned','warm']) {
          await save(expression+(tier==='low'?'-low':''))
        }
      }
      if(tier==='high'){
        if(wrinkles) for(const side of ['left','right','macro','flat']) await save(side)
        for(const shot of ['front','walk','threequarter','profile','night','blink','emotion','speech','speech-tl','speech-yue']) await save(shot)
        fs.mkdirSync(path.join(out,'sequence'))
        for(let i=0;i<120;i++) await save('sequence/'+i,i)
        execFileSync('ffmpeg',['-loglevel','error','-framerate','20','-i',out+'/sequence/%d.jpg',
          '-itsoffset','0.5','-i',voice,'-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-t','6',out+'/motion.mp4'])
      } else await save(tier)
      await page.close()
    }
  }
} finally {
  await browser?.close()
  await server.close()
}
