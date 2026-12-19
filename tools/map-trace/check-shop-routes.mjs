// Run from the repository root with Chrome installed.
import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
let browser
try {
  await server.listen()
  browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage()
  await page.goto(server.resolvedUrls.local[0] + '?textures=low', { waitUntil: 'commit' })
  await page.waitForFunction(() => document.querySelector('#startup').hidden, null, { timeout: 180000 })
  const depths = await page.evaluate(async () => {
    const { openAt } = await import('/world/kowloon/north-block/walk.ts')
    const { shopAt, shops } = await import('/world/kowloon/north-block/shops.ts')
    // Sample connected walking space from Mei's starting position on the road.
    const step = .1, minX = -16, minZ = -4, width = 310, height = 450
    const seen = new Uint8Array(width * height)
    const queue = []
    const depth = Object.fromEntries(shops.map(shop => [shop.kind, 0]))
    function visit(i, j) {
      if (i < 0 || i >= width || j < 0 || j >= height) return
      const index = j * width + i
      if (seen[index]) return
      seen[index] = 1
      if (openAt(minX + i * step, minZ + j * step, .21)) queue.push(index)
    }
    visit(Math.round(-minX / step), Math.round((-3 - minZ) / step))
    for (let head = 0; head < queue.length; head++) {
      const index = queue[head], i = index % width, j = Math.floor(index / width)
      const x = minX + i * step, z = minZ + j * step
      const shop = shopAt(x, z, .21)
      if (shop) depth[shop.kind] = Math.max(depth[shop.kind], (x - shop.x) * shop.nx + (z - shop.z) * shop.nz)
      visit(i + 1, j)
      visit(i - 1, j)
      visit(i, j + 1)
      visit(i, j - 1)
    }
    return depth
  })
  for (const [kind, metres] of Object.entries(depths)) {
    // The barber's chair is close to the threshold. Other shops have a deeper aisle.
    if (metres < (kind === 'barber' ? 1 : 1.5)) throw Error('No route into the ' + kind + ' shop')
    console.log(kind + ': ' + metres.toFixed(2) + ' m inside')
  }
} finally {
  await browser?.close()
  await server.close()
}
