// Receive only uncached camera groups from study.py. No game inputs or timed waits.
import { chromium } from 'playwright'
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export function renderPose({ position, target, fov, tier }) {
  if (document.querySelector('#textures').dataset.active !== tier) throw Error('Unexpected texture fallback')
  window.__shot = camera => {
    camera.clearViewOffset()
    camera.position.set(...position)
    camera.lookAt(...target)
    camera.fov = fov
    camera.updateProjectionMatrix()
  }
  return window.renderStudy()
}

export async function renderBatch(browser, origin, requests) {
  const groups = new Map()
  for (const request of requests) {
    const { block, time, tier, size } = request.camera
    const key = JSON.stringify([block, time, tier, size])
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(request)
  }
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  try {
    for (const group of groups.values()) {
      const { block, time, tier, size:[width, height] } = group[0].camera
      const url = new URL('/', origin)
      url.search = new URLSearchParams({ time, textures:tier, story:'off', studyCapture:'1',
        ...(block ? { preview:'block', view:'road' } : { area:'lane' }) })
      await page.setViewportSize({ width, height })
      await page.goto(url.href, { waitUntil:'domcontentloaded' })
      await page.waitForFunction(() => window.renderStudy !== undefined ||
        document.querySelector('#startup')?.textContent.includes('could not'), null, { timeout:150000 })
      for (const { camera, file } of group) {
        if (errors.length) throw Error(errors[0])
        const png = await page.evaluate(renderPose, camera)
        if (errors.length || !png.startsWith('data:image/png;base64,')) throw Error(errors[0] || 'Empty frame')
        writeFileSync(file, Buffer.from(png.split(',')[1], 'base64'))
      }
    }
  } finally {
    await page.close()
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const requests = JSON.parse(readFileSync(0, 'utf8'))
  const { SCENE_URL, CHROMIUM_PATH } = process.env
  const url = new URL(SCENE_URL)
  if (url.protocol !== 'http:' || !['localhost','127.0.0.1'].includes(url.hostname)) throw Error('Use the local worker URL')
  const browser = await chromium.launch(CHROMIUM_PATH ? { executablePath:CHROMIUM_PATH } : { channel:'chrome' })
  try {
    await renderBatch(browser, url, requests)
  } finally {
    await browser.close()
  }
}
