// Run after building. Interrupt each startup script once and verify that
// a phone reaches the asset loaders without losing its graphics settings.
import assert from 'node:assert/strict'
import { chromium, devices, webkit } from 'playwright'
import { preview } from 'vite'

const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0 } })
let browser
try {
  browser = process.env.WEBKIT_PATH
    ? await webkit.launch({ executablePath: process.env.WEBKIT_PATH })
    : await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: 'chrome' })
  for (const name of ['index', 'preload-helper', 'main', 'street', 'references']) {
    const page = await browser.newPage({ ...devices['iPhone 13'], defaultBrowserType: undefined })
    let blocked = false, recovered = false
    await page.route('**/assets/*.js*', route => {
      const url = new URL(route.request().url())
      if (url.pathname.startsWith('/assets/' + name + '-')) {
        if (!url.searchParams.has('retry')) {
          blocked = true
          return route.abort()
        }
        recovered = true
      }
      return route.continue()
    })
    await page.goto(server.resolvedUrls.local[0], { waitUntil: 'commit' })
    await page.waitForFunction(() => document.querySelector('#startup progress')?.value >= 25)
    assert.ok(blocked && recovered, name)
    assert.equal(new URL(page.url()).searchParams.has('safe'), false)
    await page.close()
  }
  const page = await browser.newPage({ ...devices['iPhone 13'], defaultBrowserType: undefined })
  let missing, attempts = 0
  await page.route('**/assets/surface-light-*.webp*', route => {
    const url = new URL(route.request().url())
    missing ??= url.pathname
    if (url.pathname === missing && ++attempts <= 2) return route.fulfill({ status: 404 })
    return route.continue()
  })
  await page.goto(server.resolvedUrls.local[0], { waitUntil: 'commit' })
  await page.waitForFunction(() => document.querySelector('#startup progress')?.value >= 38)
  assert.equal(attempts, 3)
  await page.close()
  console.log('Recovered five startup scripts and a missing lighting image.')
} finally {
  await browser?.close()
  await server.close()
}
