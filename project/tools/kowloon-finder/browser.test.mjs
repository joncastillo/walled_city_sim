import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const root = fileURLToPath(new URL('./extension/', import.meta.url))
const manifest = JSON.parse(await readFile(root + 'manifest.json'))
let browser

before(async () => {
  browser = await chromium.launch({
    executablePath: process.env.KOWLOON_CHROMIUM,
    args: ['--disable-gpu'],
  })
})
after(() => browser?.close())

// The routes below are synthetic. No real Instagram requests or sign-in.
async function fixture(t, pageBody, path = '/gregforaday/p/a/') {
  const page = await browser.newPage()
  t.after(() => page.close())
  page.setDefaultTimeout(5000)
  await page.route('**/*', route => route.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><meta charset=utf-8><main>' + pageBody + '</main>',
  }))
  await page.goto('https://www.instagram.com' + path)
  // Keep a reference to the private panel for the test driver only.
  await page.evaluate(() => {
    const records = {}
    window.chrome.storage = { local: {
      get: async () => structuredClone(records),
      set: async edits => Object.assign(records, structuredClone(edits)),
      remove: async keys => keys.forEach(key => delete records[key]),
    } }
    const attach = HTMLElement.prototype.attachShadow
    HTMLElement.prototype.attachShadow = function (config) {
      return attach.call(this, { ...config, mode: 'open' })
    }
  })
  for (const file of ['captions.js', 'instagram.js', 'finder.js']) {
    await page.addScriptTag({ path: root + file })
  }
  return page
}

const post = (id, content, author = 'gregforaday') =>
  '<article><header><h2><a href="/' + author + '/">' + author + '</a></h2></header>' +
  '<h1>' + content + '</h1><li role="comment">Kowloon Walled City</li>' +
  '<a href="/' + author + '/p/' + id + '/"><time>6d</time></a></article>'

test('the extension uses local storage and a tab click without persistent site access', () => {
  assert.deepEqual(manifest.permissions, ['activeTab', 'scripting', 'storage'])
  assert.equal(manifest.host_permissions, undefined)
  assert.equal(manifest.content_scripts, undefined)
})

test('scan changes posts, excludes comments, waits for the author and exports only links', async t => {
  const page = await fixture(t, '<div role="dialog">' +
    post('a', 'Korea. Books in bio: City of Darkness') +
    '<button aria-label="Next">Next</button>' +
    '<button id="older"><svg aria-label="Next post"></svg></button></div>')
  await page.evaluate(posts => {
    let index = 0
    document.querySelector('[aria-label="Next"]').onclick = () => { window.wrong = true }
    document.querySelector('#older').onclick = () => {
      const [url, html] = posts[index++]
      history.pushState({}, '', url)
      setTimeout(() => {
        document.querySelector('article').outerHTML = html
        if (index === posts.length) document.querySelector('#older').remove()
      }, 160)
    }
  }, [
    ['/p/b/', post('b', 'Maps. 1. Tokyo 2. Pier 3. Kowloon Walled City 4. Island')],
    ['/p/c/', post('c', 'Kowloon Tong')],
  ])
  await page.locator('#scan').click()
  await page.getByText('3 checked / 2 matches').waitFor()
  assert.equal(await page.evaluate(() => window.wrong), undefined)
  const url = 'https://www.instagram.com/p/b/?img_index=3'
  assert.equal(await page.getByRole('link', { name: 'Photo 3' }).getAttribute('href'), url)
  await page.getByText('Review all 4 listed photos').click()
  assert.equal(await page.getByRole('link', { name: '4', exact: true }).getAttribute('href'), url.slice(0, -1) + '4')
  const download = page.waitForEvent('download')
  await page.locator('#save').click()
  const saved = JSON.parse(await readFile(await (await download).path(), 'utf8'))
  assert.deepEqual(saved.matches[0], {
    source: 'https://www.instagram.com/p/b/', kind: 'city', numbered: 4,
    slides: [{ number: 3, kind: 'city', link: url }],
    review: [1, 2, 3, 4].map(n => 'https://www.instagram.com/p/b/?img_index=' + n),
  })
  assert.equal(saved.matches[1].kind, 'district')
  assert.doesNotMatch(JSON.stringify(saved), /Maps|Tokyo|Korea|Tong|Walled City/)
  const records = await page.evaluate(() => window.chrome.storage.local.get(null))
  assert.equal(records['gregforaday/a'], null)
  assert.doesNotMatch(JSON.stringify(records), /Maps|Tokyo|Korea|Tong|Walled City/)
  await page.evaluate(() => globalThis.kowloonPanel.host.remove())
  await page.addScriptTag({ path: root + 'finder.js' })
  await page.getByText('3 checked / 2 matches').waitFor()
  page.once('dialog', dialog => dialog.accept())
  await page.getByText('Clear history').click()
  await page.getByText('0 checked / 0 matches').waitFor()
  assert.deepEqual(await page.evaluate(() => window.chrome.storage.local.get(null)), {})
})

test('only starts on Greg, never on a commenter, an unsettled URL or a different account', async t => {
  for (const html of [post('a', 'Walled City', 'someone_else'), post('z', 'Kowloon'), '<article><p>Walled City</p></article>']) {
    const page = await fixture(t, html)
    assert.equal(await page.evaluate(() => globalThis.kowloonInstagram.current()), undefined)
    await page.close()
  }
})

test('recognises the standalone caption layout and distinguishes the slide arrow', async t => {
  const page = await fixture(t, '<header><a href="/gregforaday/">gregforaday</a></header>' +
    '<li><a href="/gregforaday/">gregforaday</a><time>1w</time>' +
    '<span dir="auto">1. Rooftop 2. Walled City 3. Airport</span></li>' +
    '<li><span dir="auto">Kowloon</span></li><button aria-label="Next">Next</button>')
  await page.locator('#scan').click()
  assert.match(await page.locator('#status').textContent(), /No Next post/)
  assert.equal(await page.getByText('Photo 2').count(), 1)
})

test('scan opens a visible profile tile, pauses on command and stops when hidden', async t => {
  const page = await fixture(t, '<a href="/gregforaday/p/a/" style="display:block;height:100px">Photo</a>', '/gregforaday/')
  await page.evaluate(html => {
    document.querySelector('main a').onclick = event => {
      event.preventDefault()
      history.pushState({}, '', '/p/a/')
      document.querySelector('main').innerHTML = html + '<button aria-label="Next post">Older</button>'
    }
  }, post('a', 'Kowloon'))
  await page.locator('#scan').click()
  await page.getByText('1 checked / 1 matches').waitFor()
  await page.getByRole('button', { name: 'Stop', exact: true }).click()
  assert.match(await page.locator('#status').textContent(), /Paused/)
  await page.locator('#scan').click()
  await page.addScriptTag({ path: root + 'finder.js' })
  assert.equal(await page.locator('#scan').isVisible(), false)
  await page.addScriptTag({ path: root + 'finder.js' })
  assert.equal(await page.locator('#scan').textContent(), 'Continue')
  assert.equal(await page.locator('#count').textContent(), '1 checked / 1 matches')
})

test('separates shared gallery posts reached from the profile from other authors', async t => {
  const shared = post('b', 'Kowloon Walled City', 'gallery')
    .replace('</h2>', '</h2> and 3 others')
    .replace('<time>', '<time datetime="1989-10-05T02:00:00Z">')
  const page = await fixture(t, '<div role="dialog">' + post('a', 'Tokyo') +
    '<button id="older" aria-label="Next post">Next post</button></div>')
  await page.evaluate(html => {
    document.querySelector('#older').onclick = () => {
      history.pushState({}, '', '/p/b/')
      document.querySelector('article').outerHTML = html
      document.querySelector('#older').remove()
    }
  }, shared)
  await page.locator('#scan').click()
  await page.getByText('2 checked / 1 matches').waitFor()
  assert.equal(await page.getByText('Shared / Walled City / 1989-10-05').count(), 1)
  assert.match(await page.locator('#position').textContent(), /1989-10-05/)
  assert.equal(await page.evaluate(() => globalThis.kowloonInstagram.current()), undefined)
  await page.evaluate(() => document.querySelector('header').lastChild.remove())
  assert.equal(await page.evaluate(() => globalThis.kowloonInstagram.current(true)), undefined)
})

test('reads below the fold even when a comment spinner is still busy', async t => {
  const html = post('a', '1. Airport 2. Pier<br>' + '<br>'.repeat(30) + '3. Walled City')
    .replace('<h1>', '<h1 style="height:60px;overflow:auto">')
    .replace('role="comment"', 'role="comment" aria-busy="true"')
  const page = await fixture(t, html)
  await page.locator('#scan').click()
  await page.getByText('Photo 3').waitFor()
  assert.equal(await page.locator('h1').evaluate(e => e.scrollTop), 0)
})

test('a missing caption needs matching visible media and a dated permalink', async t => {
  const html = post('a', '').replace('<h1></h1>', '<video width="240" height="200"></video>')
  const page = await fixture(t, html)
  assert.equal(await page.evaluate(() => globalThis.kowloonInstagram.current()), undefined)
  assert.equal(await page.evaluate(() => globalThis.kowloonInstagram.current(false, true).text), '')
  await page.evaluate(() => document.querySelector('video').remove())
  assert.equal(await page.evaluate(() => globalThis.kowloonInstagram.current(false, true)), undefined)
})

test('a delayed captionless post is exported as unread and kept out of the match count', async t => {
  const page = await fixture(t, post('a', 'Tokyo') + '<button aria-label="Next post">Older</button>')
  await page.evaluate(html => {
    document.querySelector('button').onclick = () => {
      history.pushState({}, '', '/p/b/')
      document.querySelector('article').outerHTML = html
      document.querySelector('button').remove()
    }
  }, post('b', '').replace('<h1></h1>', '<video width="240" height="200"></video>'))
  await page.locator('#scan').click()
  await page.getByText('1 checked / 0 matches / 1 unread').waitFor({ timeout: 12500 })
  const download = page.waitForEvent('download')
  await page.locator('#save').click()
  const saved = JSON.parse(await readFile(await (await download).path(), 'utf8'))
  assert.equal(saved.checked, 1)
  assert.deepEqual(saved.matches, [])
  assert.deepEqual(saved.unread, ['https://www.instagram.com/p/b/'])
})

test('a tagged publisher before the post header cannot override the photographer', async t => {
  const tag = '<a href="/publisher/">publisher</a>'
  const html = post('a', 'A book about Japan').replace('<article>', '<article>' + tag)
  const page = await fixture(t, html)
  assert.equal(await page.evaluate(() => globalThis.kowloonInstagram.current()?.text), 'A book about Japan')
  await page.evaluate(() => {
    document.querySelector('article').firstElementChild.outerHTML = '<a href="/gregforaday/">gregforaday</a>'
    document.querySelector('header').innerHTML = '<a href="/someone_else/">someone_else</a>'
  })
  assert.equal(await page.evaluate(() => globalThis.kowloonInstagram.current()), undefined)
})
