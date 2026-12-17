import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
let browser
try {
  await server.listen()
  browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage({ viewport: { width: 640, height: 400 } })
  const errors = new Set()
  page.on('pageerror', (error) => errors.add(error.message))
  page.on('console', (msg) => {
    if (msg.text().startsWith('Overlapping ') || msg.type() === 'error') errors.add(msg.text())
  })
  for (const query of ['', '?home=original']) {
    await page.goto(server.resolvedUrls.local[0] + query)
    await page.waitForSelector('canvas[data-seams]', { timeout: 10000 })
    if ((await page.getAttribute('canvas', 'data-seams')) !== '0')
      errors.add('Scene has overlapping faces')
  }
  await page.evaluate(async () => {
    const { openAt } = await import('/world/kowloon/kwong-ming/workshop/plan.ts')
    for (const radius of [0.21, 0.3]) {
      for (let i = 0; i <= 100; i++) {
        if (!openAt((-1.97 * i) / 100, 3, radius) || !openAt(-1.97, 3 - i * 0.018, radius))
          throw Error('Blocked salon approach for radius ' + radius)
      }
    }
  })
  if (errors.size) throw new Error([...errors].join('\n'))
  console.log('No exposed overlaps detected in either home layout.')
} finally {
  await browser?.close()
  await server.close()
}
