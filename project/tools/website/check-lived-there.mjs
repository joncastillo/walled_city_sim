// Speak, write, send and remove a memory on the built page, with a made-up microphone. Nothing leaves this computer.
// Run after the website build with node project/tools/website/check-lived-there.mjs [PICTURE_FOLDER].
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const dist = fileURLToPath(new URL('../../.local/site-dist/', import.meta.url)), pictures = process.argv[2]
const browser = await chromium.launch({ channel: 'chrome',
  args: ['--disable-gpu', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] })

async function visit(name, options, { microphone = true } = {}) {
  const page = await browser.newPage(options), sent = [], errors = []
  let answer = 201
  page.setDefaultTimeout(6000)
  page.on('pageerror', error => errors.push(error.message))
  page.on('dialog', dialog => dialog.accept())
  if (!microphone) await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('no', 'NotAllowedError') }
  })
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.pathname.startsWith('/api/contribute/memories')) {
      sent.push({ path: url.pathname, body: route.request().postDataBuffer()?.toString('latin1') ?? '' })
      return route.fulfill({ status: answer, json: answer === 201 ? { id: 'one', key: 'two' } : { error: 'no' } })
    }
    const path = join(dist, url.pathname)
    return path.startsWith(dist) && existsSync(path) ? route.fulfill({ path }) : route.abort()
  })
  await page.goto('http://localhost/progress/lived-there.html')
  const shot = step => pictures && page.screenshot({ path: `${pictures}/${name}-${step}.png`, fullPage: true })
  const fits = async step => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ' ' + step)
  return { page, sent, errors, shot, fits, answer: status => { answer = status } }
}

const phone = { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true }, desk = { viewport: { width: 1280, height: 800 } }
async function speaks(name, options, english) {
  const { page, sent, errors, shot, fits, answer } = await visit(name, options)
  assert.equal(await page.getAttribute('html', 'lang'), 'zh-HK')
  if (english) await page.click('#language')
  assert.equal(await page.getAttribute('html', 'lang'), english ? 'en' : 'zh-HK')
  await shot('1-start')
  await fits('start')
  await page.click('#speak')
  await page.waitForSelector('[data-step=recording]:visible')
  await page.waitForFunction(() => document.getElementById('time').textContent >= '0:02')
  await shot('2-recording')
  await fits('recording')
  await page.click('#done')
  await page.waitForSelector('#audio[src]', { state: 'attached' })
  await shot('3-tell')
  await fits('tell')
  await page.click('#play')
  await page.waitForFunction(() => document.getElementById('audio').currentTime > .2)
  // A failed send keeps the recording.
  answer(500)
  await page.click('#send')
  await page.waitForSelector('#problem:not(:empty)')
  answer(201)
  await page.fill('[name=place]', 'Lung Chun Road')
  await page.check('[name=quote]')
  await page.click('#send')
  await page.waitForSelector('[data-step=thanks]:visible')
  await shot('4-thanks')
  const last = sent.at(-1).body
  assert.match(last, /name="sound"/)
  assert.match(last, /Lung Chun Road/)
  assert.match(last, english ? /language"\s+en/ : /language"\s+yue/)
  assert.ok(last.length > 5000, 'the recording has sound in it')
  // The first press only asks.
  const before = sent.length
  await page.click('#remove')
  assert.equal(sent.length, before)
  await page.click('#remove')
  await page.waitForSelector('#remove', { state: 'hidden' })
  assert.deepEqual([sent.at(-1).path, sent.at(-1).body], ['/api/contribute/memories/remove', '{"id":"one","key":"two"}'])
  assert.deepEqual(errors, [])
  await page.close()
}
async function writes() {
  const { page, sent, errors, shot } = await visit('written', phone, { microphone: false })
  await page.click('#speak')
  await page.waitForSelector('#text:visible')
  assert.notEqual(await page.textContent('#problem'), '')
  await page.click('#send')
  assert.equal(sent.length, 0)
  await page.fill('#text', 'We lived above the noodle shop.')
  await shot('3-tell')
  await page.click('#send')
  await page.waitForSelector('[data-step=thanks]:visible')
  assert.match(sent[0].body, /noodle shop/)
  const low = await page.locator('button:visible, a:visible').evaluateAll(all => all.filter(one => one.offsetHeight < 56).map(one => one.textContent))
  assert.deepEqual(low, [])
  assert.deepEqual(errors, [])
  await page.close()
}
try {
  await Promise.all([speaks('phone', phone, false), speaks('desk', desk, true), writes()])
  console.log('Speaking, writing, sending and removing a memory passed on a phone and a computer')
} finally { await browser.close() }
