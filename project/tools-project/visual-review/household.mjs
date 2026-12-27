// Capture the game generators once. The resulting catalogue also works offline.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const report = JSON.parse(execFileSync(process.execPath, ['tools-project/repeated-props.mjs'], {encoding:'utf8'}))
const server = await createServer({
  server: {host:'127.0.0.1',port:0,hmr:false,watch:null}, logLevel:'error',
  plugins: [{
    name: 'catalogue-three',
    resolveId(id) { if (id === '/catalogue-three.js') return '\0catalogue-three' },
    load(id) { if (id === '\0catalogue-three') return "export * from 'three'" },
  }],
})
let browser
try {
  await server.listen()
  browser = await chromium.launch({
    ...(process.env.CHROMIUM_PATH ? {executablePath: process.env.CHROMIUM_PATH} : {channel:'chrome'}),
    args: ['--enable-unsafe-swiftshader','--disable-dev-shm-usage']
  })
  const page = await browser.newPage()
  await page.goto(server.resolvedUrls.local[0]+'package.json')
  const gallery = await page.evaluate(async () => {
    window.__TEXTURE_TIERS__ = {}
    window.__SURFACE_HASHES__ = {}
    const { conditions } = await import('/materials/condition.ts')
    const { crt } = await import('/components/household/crt/index.ts')
    const { windowAircons } = await import('/components/household/window-aircon/index.ts')
    const { utensilRail } = await import('/components/household/utensil-rail/index.ts')
    const T = await import('/catalogue-three.js')
    await (await import('/materials/painted.ts')).loadPainted()
    const ac = windowAircons(false)
    const renderer = new T.WebGLRenderer({antialias:true, preserveDrawingBuffer:true})
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFSoftShadowMap
    const scene = new T.Scene()
    const sun = new T.DirectionalLight(0xfff3e1, 2.45)
    sun.position.set(2,4,3)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024,1024)
    Object.assign(sun.shadow.camera,{left:-1,right:1,top:1,bottom:-1})
    sun.shadow.normalBias = .0015
    scene.add(sun,new T.HemisphereLight(0xfff9f3,0xf4e1cd,1.65))
    const backdrop = new T.Mesh(new T.PlaneGeometry(15,15),new T.MeshStandardMaterial({color:'#968d80'}))
    backdrop.receiveShadow = true
    scene.add(backdrop)
    scene.background = new T.Color('#dcd6cb')
    const objects = []
    function capture(category, name, seed, make) {
      const rail = category === 'Utensils', tv = category === 'TV'
      const width = rail ? 1260 : 780, height = rail ? 450 : 590
      renderer.setSize(width,height)
      const camera = new T.PerspectiveCamera(30,width/height,.01,20)
      if (rail) {
        backdrop.position.set(0,0,-.065)
        backdrop.rotation.x = 0
        camera.position.set(.09,.03,.994)
        camera.lookAt(0,0,0)
      } else {
        backdrop.rotation.x = -Math.PI/2
        camera.position.set(...(tv ? [.46,.44,1.11] : [.74,.6,1.52]))
        camera.lookAt(0,tv ? .209 : .25,.025)
      }
      const images = {}
      for (const state of conditions) {
        const obj = make(state)
        let metadata
        obj.traverse(o => {
          if(o.isMesh) o.castShadow = true
          if(o.userData.condition) metadata = o.userData
        })
        if(metadata?.condition !== state || metadata.working !== (state !== 'broken')) throw Error(name+' '+state+' missing condition')
        if (['repaired','broken','damaged'].includes(state) && !metadata.intentionalDamage) throw Error(name+' missing damage tag')
        scene.add(obj)
        renderer.render(scene,camera)
        images[state] = { src:renderer.domElement.toDataURL('image/webp',.9), note:metadata.intentionalDamage }
        scene.remove(obj)
      }
      if (new Set(Object.values(images).map(i=>i.src)).size !== conditions.length) throw Error(name+' identical renders')
      objects.push({category,name,seed,images})
    }
    for(const [seed,name] of ['Walnut tabletop','Push-button colour','Ivory portable','Red portable'].entries())
      capture('TV',name,seed,state=>crt(seed,state))
    for(const [i,seed] of [1,2,6,9].entries()) capture('Air conditioner','Window unit '+(i+1),seed,state=>{
      const unit = ac(seed,state)
      unit.position.y = .25
      return unit
    })
    for(const [i,seed] of [15,22,29].entries()) capture('Utensils','Kitchen 1'+'ABC'[i],seed,state=>{
      const group = new T.Group()
      utensilRail(group,-.665,.175,0,seed,true,state)
      return group
    })
    return {objects,conditions}
  })
  const template = readFileSync(new URL('household.html',import.meta.url),'utf8')
  const json = JSON.stringify({...gallery,report,
    reference:'data:image/jpeg;base64,'+readFileSync('public/references/study-6.jpg','base64')}).replaceAll('<','\\u003c')
  mkdirSync('.local/catalogue',{recursive:true})
  writeFileSync('.local/catalogue/variants.html', template.replace('/* DATA */',()=>json))
  console.log(gallery.objects.length, 'models x', gallery.conditions.length, 'conditions in .local/catalogue/variants.html')
} finally {
  await browser?.close()
  await server.close()
}
