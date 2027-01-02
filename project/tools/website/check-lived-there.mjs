// Speak, write, add photos, mark pictures, send and remove on the built page, with a made-up microphone. Nothing leaves this computer.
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
    if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('no', 'NotAllowedError') }
  })
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.pathname === '/api/contribute/memories/check') return route.fulfill({ json: { siteKey: null } })
    if (url.pathname.startsWith('/api/contribute/memories')) {
      sent.push({ path: url.pathname, body: route.request().postDataBuffer()?.toString('latin1') ?? '' })
      return route.fulfill({ status: answer, json: answer === 201 ? { id: 'one', key: 'two' } : { error: 'no' } })
    }
    const path = join(dist, url.pathname === '/' ? 'progress/welcome.html' : url.pathname)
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
  await page.fill('#text', 'Something to clear')
  await page.fill('[name=place]', 'Lo Yan Street')
  await page.reload()
  assert.deepEqual([await page.inputValue('#text'), await page.inputValue('[name=place]')], ['Something to clear', 'Lo Yan Street'])
  // The warning can be refused. Starting over leaves nothing behind.
  await page.click('#clear')
  await shot('2-warning')
  await page.click('#keep')
  assert.equal(await page.inputValue('#text'), 'Something to clear')
  await page.click('#clear')
  await page.click('#startOver')
  await page.waitForSelector('#speak:visible')
  await page.reload()
  await page.waitForSelector('#speak:visible')
  assert.deepEqual([await page.inputValue('#text'), await page.inputValue('[name=place]')], ['', ''])
  await page.click('#write')
  await page.fill('#text', 'We lived above the noodle shop.')
  await shot('3-tell')
  await page.click('#send')
  await page.waitForSelector('[data-step=thanks]:visible')
  assert.match(sent[0].body, /noodle shop/)
  await page.reload()
  await page.waitForSelector('#speak:visible')
  await page.click('#back')
  await page.waitForURL('http://localhost/#city')
  await page.goBack()
  await page.waitForSelector('#speak:visible')
  const low = await page.locator('button:visible, a:visible').evaluateAll(all => all.filter(one => one.offsetHeight < 56).map(one => one.textContent))
  assert.deepEqual(low, [])
  assert.deepEqual(errors, [])
  await page.close()
}

// A large photo with a hidden location goes out smaller and without it.
async function addsPhotos() {
  const { page, sent, errors, shot, fits } = await visit('photo', phone)
  const made = await page.evaluate(() => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 3200, height: 2000 }), paper = canvas.getContext('2d')
    paper.fillStyle = '#963'
    paper.fillRect(0, 0, 3200, 2000)
    return canvas.toDataURL('image/jpeg').split(',')[1]
  })
  const plain = Buffer.from(made, 'base64'), hidden = Buffer.from('Exif\0\0SECRET-PLACE'), head = Buffer.from([0xff, 0xe1, 0, hidden.length + 2])
  const photo = { name: 'home.jpg', mimeType: 'image/jpeg', buffer: Buffer.concat([plain.subarray(0, 2), head, hidden, plain.subarray(2)]) }
  await page.setInputFiles('#photos', { name: 'broken.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('no') })
  await page.waitForSelector('#startProblem:not(:empty)')
  await page.setInputFiles('#photos', photo)
  await page.waitForSelector('#tray li')
  await shot('3-tell')
  await fits('tell')
  await page.setInputFiles('#photos', photo)
  await page.waitForFunction(() => document.querySelectorAll('#tray li').length === 2)
  await page.click('#tray li button')
  await page.waitForFunction(() => document.querySelectorAll('#tray li').length === 1)
  // Typed words stay and go along with a recording.
  await page.click('#typeAbout')
  await page.fill('#text', 'My aunt took it')
  await page.click('#back')
  await page.setInputFiles('#photos', photo)
  await page.waitForFunction(() => document.querySelectorAll('#tray li').length === 1)
  await page.click('#speakAbout')
  await page.waitForFunction(() => document.getElementById('time').textContent >= '0:01')
  await page.click('#done')
  await page.waitForSelector('#spoken:visible')
  assert.equal(await page.isChecked('[name=show_photos]'), false)
  await shot('4-spoken')
  await page.click('#send')
  await page.waitForSelector('[data-step=thanks]:visible')
  const { body } = sent[0]
  assert.equal(body.split('name="photo"').length, 2)
  assert.match(body, /name="sound"/)
  assert.match(body, /My aunt took it/)
  assert.ok(!body.includes('SECRET-PLACE') && !body.includes('show_photos'))
  const at = body.indexOf('\xff\xc0')
  assert.equal(body.charCodeAt(at + 7) * 256 + body.charCodeAt(at + 8), 2400)
  assert.deepEqual(errors, [])
  await page.close()
}

async function marksPictures(name, options) {
  const { page, sent, errors, shot, fits } = await visit(name, options)
  await page.click('#language')
  await page.click('#look')
  const first = await page.textContent('#scene')
  await shot('1-picture')
  await fits('picture')
  await page.click('#right')
  await page.waitForFunction(was => document.getElementById('scene').textContent !== was, first)
  await page.waitForTimeout(700)
  assert.match(sent[0].body, /verdict"\s+right/)
  // A swipe turns the picture and leaves no pin.
  const box = await page.locator('#view').boundingBox(), y = box.y + box.height / 2
  const swipe = async (from, to) => {
    await page.mouse.move(box.x + box.width * from, y)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width * to, y, { steps: 4 })
    await page.mouse.up()
  }
  const second = await page.textContent('#scene')
  await swipe(.3, .8)
  assert.equal(await page.textContent('#scene'), first)
  await swipe(.8, .3)
  assert.equal(await page.textContent('#scene'), second)
  assert.equal(await page.locator('.pin:visible').count(), 0)
  await page.mouse.click(box.x + box.width * .25, box.y + box.height * .5)
  await page.waitForSelector('#view .pin:visible')
  await shot('2-pin')
  await page.click('#typeWrong')
  await page.click('#send')
  assert.equal(sent.length, 1, 'a pin alone is not sent')
  await page.fill('#text', 'The tap was on the left')
  await page.reload()
  await page.waitForSelector('#marked:visible')
  assert.equal(await page.inputValue('#text'), 'The tap was on the left')
  await shot('3-words')
  await page.click('#send')
  await page.waitForSelector('[data-step=thanks]:visible')
  const { body } = sent[1], axis = letter => Number(body.match(new RegExp('name="' + letter + '"\\s+(\\d+)'))[1])
  assert.match(body, /verdict"\s+wrong/)
  assert.ok(Math.abs(axis('x') - 250) < 12 && Math.abs(axis('y') - 500) < 12, 'the pin is where the press was')
  await page.click('#another')
  await page.waitForSelector('#view:visible')
  assert.equal(await page.locator('.pin:visible').count(), 0)
  assert.deepEqual(errors, [])
  await page.close()
}
try {
  await Promise.all([speaks('phone', phone, false), speaks('desk', desk, true), writes(), addsPhotos(),
    marksPictures('marks-phone', phone), marksPictures('marks-desk', desk)])
  console.log('Speaking, writing, adding photos, marking pictures, sending and removing a memory passed on a phone and a computer')
} finally { await browser.close() }
