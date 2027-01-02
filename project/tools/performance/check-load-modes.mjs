// Enter and leave a storey in each lighter loading mode. Build first.
import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'

const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] })
try {
  for (const mode of process.argv.slice(2).length ? process.argv.slice(2) : ['scene']) {
    const page = await browser.newPage({ viewport: { width: 960, height: 600 } })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto(server.resolvedUrls.local[0] + '?stats&start=meiDoor&loading=' + mode, { waitUntil: 'commit' })
    await page.waitForFunction(() => window.kowloonStats && window.kowloonLoading, null, { timeout: 300000 })
    const go = (x, y, z) => page.evaluate(async ([x, y, z]) => {
      const scene = window.sceneEntities('scene').next().value.node
      scene.userData.walker.position.set(x, y, z)
      await new Promise(resolve => setTimeout(resolve, 300))
      const cover = document.querySelector('canvas + canvas')
      const during = cover ? cover.style.opacity : null
      await new Promise(resolve => setTimeout(resolve, 2500))
      return { ...window.kowloonLoading(), during, after: cover ? getComputedStyle(cover).opacity : null }
    }, [x, y, z])
    const street = await page.evaluate(() => window.kowloonLoading())
    // A storey of Mei's building, or a roof far above the street for the distance mode.
    const inside = mode === 'scene' ? await go(-2.2, 2.88, -1.6) : await go(-8.62, 32.8, -9)
    const back = await go(-.2, 0, -3.1)
    console.log(mode, JSON.stringify({ street, inside, back }))
    assert.deepEqual(errors, [])
    assert.ok(inside.loaded < street.loaded * .9, 'moving away unloads part of the world')
    assert.ok(Math.abs(back.loaded - street.loaded) < street.loaded * .15, 'coming back loads it again')
    if (mode === 'scene') {
      assert.equal(street.zone, 'outside')
      assert.equal(inside.zone, 'mei1')
      assert.equal(back.zone, 'outside')
      assert.equal(inside.during, '1', 'a still covers the change')
      assert.equal(inside.after, '0', 'the still fades out')
    }
    await page.close()
  }
  console.log('Loading modes pass')
} finally {
  await browser.close()
  await server.httpServer.close()
}
