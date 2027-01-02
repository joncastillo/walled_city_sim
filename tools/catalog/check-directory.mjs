// Exercise offline search, filters, bookmarks, usage links, keyboard access and narrow screens.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright'

const home = new URL('../index.html',import.meta.url)
const folder = new URL('../../.local/places/',import.meta.url)
const capture = process.argv.includes('--screens')
if (capture) await mkdir(folder,{recursive:true})

async function exercise(browser,width,height) {
  const page = await browser.newPage({viewport:{width,height}})
  const errors = []
  page.setDefaultTimeout(6500)
  page.on('pageerror',e => errors.push(e.message))
  page.on('request',req => {
    if (!req.url().startsWith('file:')) errors.push(req.url())
  })
  // Copy tests leave the reader's clipboard alone.
  await page.addInitScript(() => {
    const value = {writeText:async text => { window.lastCopy = text }}
    Object.defineProperty(navigator,'clipboard',{value})
  })
  const find = selector => page.locator(selector)
  const check = async name => {
    const overflow = await page.evaluate(() => {
      const doc = document.documentElement
      const box = document.querySelector('dialog[open]')
      return Math.max(doc.scrollWidth-doc.clientWidth,box ? box.scrollWidth-box.clientWidth : 0)
    })
    assert.ok(overflow<=1,name+' at '+width+'px overflows by '+overflow+'px')
    if (capture) {
      const path = fileURLToPath(new URL('dir-'+width+name+'.jpg',folder))
      await page.screenshot({path,quality:88})
    }
  }
  await page.goto(home.href)
  const counts = await page.evaluate(() => [window.toolDirectory.folders.length,window.toolDirectory.files.length])
  assert.deepEqual(errors,[])
  assert.equal(await find('.card').count(),counts[0])
  await check('')
  await page.keyboard.press('/')
  assert.equal(await page.evaluate(() => document.activeElement.id),'search')
  await find('#search').fill('check-objects.mjs')
  const first = find('.row').first()
  assert.equal(await first.getAttribute('data-file'),'project/tools/city/check-objects.mjs')
  await first.click()
  const modal = find('dialog[open]')
  await modal.waitFor()
  assert.equal(await find('#heading').innerText(),'check-objects.mjs')
  await find('#detail [data-copy]').last().click()
  assert.equal(await page.evaluate(() => window.lastCopy),'project/tools/city/check-objects.mjs')
  await check('-detail')
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !document.querySelector('dialog[open]') && !location.hash.includes('file='))
  await find('#search').fill('project/tools/bake-surfaces.mjs')
  await find('#results [data-file="project/tools/bake-surfaces.mjs"]').click()
  await find('#detail [data-file]').click()
  assert.equal(await find('#heading').innerText(),'bake-surfaces.mjs')
  assert.match(await find('#detail').innerText(),/project\/tools\/lighting\/bake-surfaces\.mjs/)
  await find('#detail [data-browse]').click()
  assert.equal(await find('#summary h2').innerText(),'Lighting and shadows')
  await find('#reset').click()
  await find('[data-area=Map]').click()
  await find('[data-folder="project/tools/city"]').click()
  await check('-city')
  await page.reload()
  assert.equal(await find('#summary h2').innerText(),'City survey')
  await find('#reset').click()
  await find('#scope').selectOption('Shared')
  await find('#status').selectOption('Unconfirmed')
  assert.ok(await find('.row').count()>0)
  assert.ok(await find('.row').evaluateAll(rows => rows.every(row =>
    row.dataset.file.startsWith('tools/') && row.querySelector('.Unconfirmed'))))
  await find('#search').fill('unlikely-to-match-00021')
  await find('[data-reset]').click()
  await find('[data-mode=files]').click()
  const before = await find('.row').count()
  await find('#more').click()
  assert.ok(await find('.row').count()>before)
  await page.goto(home.href+'#folder=project/tools/city/review-places')
  await find('[data-file="project/tools/city/review-places/run.py"]').waitFor()
  await find('#guide').click()
  assert.equal(await find('#heading').innerText(),'Directory guide')
  await check('-guide')
  await find('dialog form button').click()
  assert.deepEqual(errors,[])
  console.log(browser.browserType().name(),width,counts[0],'groups,',counts[1],'files checked')
  await page.close()
}

for (const [engine,viewports] of [[chromium,[[1440,960],[320,693]]],[webkit,[[390,844],[1024,768]]]]) {
  const browser = await engine.launch(engine===chromium ? {channel:'chrome'} : {})
  try {
    for (const [width,height] of viewports) await exercise(browser,width,height)
  } finally {
    await browser.close()
  }
}
