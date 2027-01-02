// Run after source_review.py. Keep the report and all requests local.
import {chromium,webkit} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const {summary} = JSON.parse(readFileSync('.local/places/sources.json','utf8'))
for (const [name,engine,width,height] of [['desktop',chromium,1440,960],['phone',webkit,390,844]]) {
 const browser=await engine.launch(engine===chromium?{channel:'chrome',args:['--disable-gpu']}:{} )
 try{
 const page=await browser.newPage({viewport:{width,height}})
 const errors=[]
 page.setDefaultTimeout(7500)
 page.on('pageerror',e=>errors.push(String(e)))
 page.on('request',r=>{if(!r.url().startsWith("file:"))errors.push(r.url())})
 await page.goto(pathToFileURL('.local/places/sources.html').href)
 const count=()=>page.locator('article').count()
 const fits=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await fits()
 assert.equal(await count(),24)
 await page.locator("#collection").selectOption("map")
 await page.locator("#basis").selectOption("linked")
 assert.match(await page.locator('#count').innerText(),/of 40$/)
 await page.locator('#next').click()
 assert.match(await page.locator('#count').innerText(),/^25 to 40/)
 await page.locator('#previous').click()
 await page.locator("#basis").selectOption("all")
 await page.locator('#query').fill("building/back-10-19/meters/main-fuse")
 assert.equal(await count(),1)
 await page.locator('summary').click()
 assert.match(await page.locator('details').innerText(),/047-P1\/fuse-board/)
 await fits()
 await page.locator('#query').fill("047-P1")
 assert.equal(await count(),24)
 await page.locator('#query').fill("")
 await page.locator("#collection").selectOption("scene")
 await page.locator("#basis").selectOption("unrecorded")
 assert.equal(await page.locator('#count').innerText(),'1 to 24 of '+summary.scene.unrecorded.toLocaleString('en-US'))
 await page.locator('#query').fill('/roof-clutter/road-roof-shed')
 assert.equal(await count(),0)
 await page.locator("#basis").selectOption("all")
 await page.locator('#query').fill('noodle-kettle')
 assert(await count()>0)
 await fits()
 console.log(name,'map and scene filters, source and object search, paging, width',width,'offline')
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
