// With npm run review:objects running, exercise the viewer on a private loopback origin.
// The stub accepts captures in memory. No files are written to the scene.
import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import { unzipSync, strFromU8 } from 'fflate'
import { createHash } from 'node:crypto'

const viewer='http://127.0.0.1:'+(process.env.OBJECT_REVIEW_PORT||5217)+'/tools/object-review/'
const args=process.argv.includes('software')?['--use-angle=swiftshader','--disable-gpu-compositing']:['--enable-gpu']
const browser=await chromium.launch({channel:'chrome',args})
const id='object-review/'+('b'.repeat(32))
const sum=data=>createHash('sha256').update(data).digest('hex')
let saved,files,submissions=0
const errors=[]
try {
  const page=await browser.newPage({viewport:{width:1360,height:820}})
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/__scene/objects/**',async r=>{
    const req=r.request()
    const url=new URL(req.url())
    const reply=json=>r.fulfill({json})
    if (url.pathname.endsWith('/version')) return reply({version:'test-revision'})
    if (url.pathname.endsWith('/capture')) {
      submissions++
      files=unzipSync(req.postDataBuffer())
      const packet=JSON.parse(strFromU8(files['record.json']))
      saved={...packet,id,created:'2026-01-01',workflow:packet.stage,files:{}}
      for (const [name,data] of Object.entries(files)) if (name!=='record.json')
        saved.files[name]={asset:name,hash:sum(data)}
      return reply({id,created:true})
    }
    if (url.pathname.endsWith('/media')) {
      const key=url.searchParams.get('asset')
      const data=files[key]
      return r.fulfill({body:Buffer.from(data),contentType:key.endsWith('.glb')?'model/gltf-binary':'image/png'})
    }
    if (url.searchParams.get('op')==='list') return reply(saved?[saved]:[])
    if (url.searchParams.get('op')==='record') return reply(saved)
    return reply([])
  })
  const click=selector=>page.locator(selector).click()
  const ready=()=>page.locator('#busy').waitFor({state:'hidden'})
  await page.goto(viewer)
  page.setDefaultTimeout(15000)
  await ready()
  const scroll=()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
  assert.equal(await scroll(),0)
  assert.match(await page.locator('#before-title').innerText(),/cane/i)
  assert.equal(await page.locator('#stage').getAttribute('data-mode'),'pair')
  const shot=async()=>{
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(null)))))
    return sum(await page.locator('canvas').screenshot())
  }
  const start=await shot()
  await click('[data-light=key]')
  assert.notEqual(await shot(),start,'Key light has no effect')
  await click('#reset-lights')
  assert.equal(await shot(),start,'Baseline changed after resetting lights')
  await click('[data-mode=wipe]')
  await page.locator('#wipe').waitFor({state:'visible'})
  await page.locator('#wipe').press('ArrowLeft')
  assert.equal(await page.locator('#wipe').inputValue(),'49')
  const track=await page.locator('#wipe').boundingBox()
  await page.mouse.move(track.x+track.width*.49,track.y+track.height/2)
  await page.mouse.down()
  await page.mouse.move(track.x+track.width*.72,track.y+track.height/2,{steps:6})
  await page.mouse.up()
  assert.ok(Number(await page.locator('#wipe').inputValue())>66)
  await click('[data-preset=edge]')
  await click('[data-view=front]')
  await click('#record')
  await page.fill('#note','Record test')
  await click('#confirm')
  await ready()
  assert.equal(submissions,1)
  assert.equal(Object.keys(files).length,9)
  for (const side of ['before','after']) {
    const checks=new Set()
    for (const light of ['neutral','current','grazing']) {
      const raw=Buffer.from(files[side+'-'+light+'.png'])
      assert.equal(raw.readUInt32BE(16),1920)
      assert.equal(raw.readUInt32BE(20),1080)
      checks.add(sum(raw))
    }
    assert.equal(checks.size,3)
  }
  assert.equal(saved.views.current.lights.key,false)
  assert.equal(saved.views.current.lights.edge,true)
  assert.deepEqual(saved.views.current.eye,saved.views.neutral.eye)
  assert.ok(saved.views.grazing.fov<saved.views.neutral.fov)
  const after=saved.files['after.glb'].hash
  await click('#history')
  await click('#records button:text("Open")')
  await ready()
  await page.locator('#pictures img').nth(5).waitFor()
  await click('#pictures button:first-child')
  await click('#lightbox [data-close]')
  await click('#close-evidence')
  await click('#history')
  await click('#records button:text("Use as before")')
  await ready()
  await click('#record')
  await click('#confirm')
  await ready()
  assert.equal(submissions,2)
  assert.equal(saved.parent,id)
  assert.equal(saved.files['before.glb'].hash,after)
  await click('#export')
  const download=page.waitForEvent('download')
  await click('#confirm')
  const path=await (await download).path()
  assert.equal(submissions,2)
  await click('#remove')
  await page.waitForSelector('#stage[data-mode=after]')
  await click('#import')
  await page.setInputFiles('#files',path)
  await ready()
  assert.equal(await page.locator('#stage').getAttribute('data-mode'),'pair')
  await page.selectOption('#subject','mei-tung')
  await ready()
  await page.waitForSelector('#stage[data-mode=after]')
  assert.equal(await page.locator('[data-mode=pair]').isDisabled(),true)
  for (const width of [1024,768,390,320]) {
    await page.setViewportSize({width,height:780})
    assert.equal(await scroll(),0,'Review overflow at '+width)
  }
  assert.deepEqual(errors,[])
  console.log('Lighting, wipe, 6 matched photos, immutable baseline, history, ZIP, estate and 5 widths passed')
} finally {
  await browser.close()
}
