// Run from the repository root with node project/tools/city/check-map.mjs [wk].
// Exercise the actual HUD, chart and transform without starting a 3D renderer.
import { chromium,webkit } from 'playwright'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
const src=readFileSync('project/index.html','utf8')
const main=src.slice(src.indexOf('<main hidden>'),src.indexOf('</main>')+7).replace('<main hidden>','<main>')
const pages=await build({stdin:{contents:`import './project/apps/style.css';import {walkingMap} from './project/apps/walking-map';import {local,planPixel} from './project/world/kowloon/survey/map';window.map=walkingMap();window.local=local;window.planPixel=planPixel`, resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'browser',format:'iife',write:false,outdir:'unused',loader:{'.svg':'dataurl','.webp':'dataurl','.png':'dataurl','.jpg':'dataurl'}})
const style=pages.outputFiles.find(f=>f.path.endsWith('.css')).text
const script=pages.outputFiles.find(f=>f.path.endsWith('.js')).text
const errors=[],wk=process.argv.includes('wk')
const browser=wk?await webkit.launch():await chromium.launch({channel:'chrome',args:['--disable-gpu']})
try {
 const scenarios=process.argv.includes('quick')?[[1280,720],[390,844]]:[[1280,720],[390,844],[667,375],[320,568],[568,320],[844,390],[1920,1080]]
 for (const [width,height] of scenarios){
 const mobile=width<=850
 const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1,reducedMotion:'reduce'})
 page.setDefaultTimeout(5000)
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/*',r=>{
   const p=new URL(r.request().url()).pathname
   if(p==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+style+' body{background:#4c5243;min-height:100dvh}</style></head><body><canvas></canvas>'+main+'<script>'+script+'</script></body></html>'})
   return r.abort()
 })
 await page.goto('http://localhost/')
 await page.waitForFunction(()=>window.map || false)
 const state=async (px,py,angle=0,alt=0)=>page.evaluate(async ([px,py,a,y])=>{
   const p=window.local([px,py])
   const q=window.planPixel(p.x,p.z)
   if(Math.hypot(q[0]-px,q[1]-py)>1e-6) throw Error('plan to scene mismatch')
   for(let i=0;i<5;i++){
    window.t=(window.t||0)+110
    map.update(p.x,p.z,y,a,'Kwong Ming Street',window.t)
    await new Promise(requestAnimationFrame)
   }
 },[px,py,angle,alt])
 // Compare the displayed map. WebKit can vary canvas readbacks even when
 // both screenshots are pixel-identical.
 const hash=async key=>createHash('sha256').update(await page.locator(key).screenshot({scale:'css'})).digest('hex')
 const dial=page.locator('#walk-map'), canvas='#walk-map canvas', sheet=page.locator('#street-plan')
 await state(742,438)
 assert.ok(await dial.isVisible())
 const start=await hash(canvas)
 const clash=await dial.evaluate(d=>{
  const r=d.getBoundingClientRect()
  return ['#pad','#controls-toggle','#object-metadata-toggle','footer','header'].filter(s=>{const b=document.querySelector(s).getBoundingClientRect();return b.width>0&&r.left<b.right&&r.right>b.left&&r.bottom>b.top&&r.top<b.bottom})
 })
 assert.deepEqual(clash,[],width+' conflict '+clash)
 await state(742,438,1.7)
 assert.notEqual(await hash(canvas),start)
 await state(276,474,2.3)
 assert.notEqual(await hash(canvas),start)
 await state(742,438)
 await dial.click()
 await sheet.waitFor()
 await page.evaluate(()=>new Promise(requestAnimationFrame))
 const fit=await page.evaluate(()=>[...document.querySelectorAll('#street-plan button,.map-credit,.map-key span')].every(b=>{let r=b.getBoundingClientRect(), s=document.querySelector('#street-plan').getBoundingClientRect();return r.x>=s.x-1&&r.right<=s.right+1&&r.bottom<=s.bottom+1&&r.y>=s.y-1}))
 assert.ok(fit,'plan clipping '+width)
 await sheet.locator('[data-all]').click()
 await page.evaluate(()=>new Promise(requestAnimationFrame))
 const overview=await hash('#street-plan canvas')
 const initialCredit=await sheet.locator('.map-credit').innerText()
 const menu=sheet.locator('[data-sites]')
 const choices=await menu.locator('option').allTextContents()
 assert.equal(new Set(choices).size,choices.length)
 const visit=async (label,year)=>{
   await menu.selectOption({label})
   await page.evaluate(()=>new Promise(requestAnimationFrame))
   const credit=await sheet.locator('.map-credit').innerText()
   assert.ok(credit.includes(label) && credit.includes(year),credit)
   assert.notEqual(await hash('#street-plan canvas'),overview)
   assert.ok(await sheet.evaluate(el=>el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1))
   if(process.env.MAP_SHOTS) await sheet.screenshot({path:process.env.MAP_SHOTS+'/'+width+'-'+label.replaceAll(' ','-')+'.png'})
 }
 await visit('Tin Hau Temple','1987')
 await visit('Well beside 8 Tai Chang Street','1987')
 await visit('Hau Wong Temple','1989')
 await visit('Cycling track','1989 aerial')
 await visit('Basketball courts','1989 survey and aerials')
 await visit('Former market site','1989 use unconfirmed')
 await visit('Kowloon City Market','1989')
 await visit('Nga Tsin Wai Road','1989')
 await visit('Transformer / Garden','1989')
 await visit('New Kowloon Cemetery No. 1','1989')
 await sheet.locator('[data-all]').click()
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
 assert.equal(await sheet.locator('.map-credit').innerText(),initialCredit)
 assert.equal(await hash('#street-plan canvas'),overview)
 await sheet.locator('[data-locate]').click()
 await page.evaluate(()=>new Promise(requestAnimationFrame))
 assert.notEqual(await hash('#street-plan canvas'),overview)
 await sheet.locator('[data-in]').click()
 await page.evaluate(()=>new Promise(requestAnimationFrame))
 const near=await hash('#street-plan canvas')
 await page.keyboard.press('ArrowRight')
 await page.evaluate(()=>new Promise(requestAnimationFrame))
 assert.notEqual(await hash('#street-plan canvas'),near)
 await page.keyboard.press('Escape')
 await sheet.waitFor({state:'hidden'})
 await page.keyboard.press('m');await sheet.waitFor()
 await page.keyboard.press('m');await sheet.waitFor({state:'hidden'})
 const mode=async m=>page.evaluate(m=>{const s=document.querySelector('#walking-map-setting');s.value=m;s.dispatchEvent(new Event('change'))},m)
 await mode('off');assert.ok(await dial.isHidden())
 await mode('fixed');await state(744,437,0,24.64)
 assert.ok(await dial.locator('span').isVisible())
 await mode('off')
 await page.reload()
 assert.equal(await page.locator('#walking-map-setting').inputValue(),'off')
 await page.keyboard.press('m')
 await sheet.waitFor()
 console.log(width,height,'ok')
 await page.close()
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
