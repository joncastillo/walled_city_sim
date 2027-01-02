import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({ server: { host: '127.0.0.1', port: 0, watch: null } })
let browser
try {
  await server.listen()
  browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage()
  page.on('console', message => {
    if (message.text().startsWith('Overlapping ')) console.warn(message.text())
  })
  page.on('pageerror', error => console.error(error.message))
  await page.goto(server.resolvedUrls.local[0] + '?checkSeams')
  const canvas = page.locator('canvas[data-seams]')
  await canvas.waitFor({ timeout: 30000 })
  const count = await canvas.getAttribute('data-seams')
  if (count !== '0') throw Error('Exposed overlapping faces: ' + count)
  console.log('No exposed overlapping box faces detected.')
} finally {
  await browser?.close()
  await server.close()
}
