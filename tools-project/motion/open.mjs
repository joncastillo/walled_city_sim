// Open the salon stage (stage.ts) in one headless browser on the GPU.
import { chromium } from 'playwright'
import { createServer } from 'vite'

export const GPU = ['--enable-gpu', '--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist']

export async function stage(query = '', html = 'stage.html') {
  const server = await createServer({ cacheDir: '.local/tmp/vite', server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, logLevel: 'error' })
  await server.listen()
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: 'chrome', args: GPU })
  const close = async () => { await browser.close(); await server.close() }
  try {
    const page = await browser.newPage({ viewport: { width: 400, height: 400 } })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
    await page.goto(server.resolvedUrls.local[0] + 'tools-project/motion/' + html + query, { timeout: 180000 })
    await page.waitForFunction(() => window.stage || window.stageError, null, { timeout: 180000, polling: 200 })
    const failed = await page.evaluate(() => window.stageError)
    if (failed) throw Error(failed + errors.join('\n'))
    return { page, close, errors }
  } catch (error) {
    await close()
    throw error
  }
}
