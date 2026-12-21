// One persistent profile and capture directory per worktree.
import { chromium } from 'playwright'
import { join } from 'node:path'

export async function checkPage(route, check) {
  const { SCENE_BROWSER, SCENE_URL, SCENE_SCREENSHOTS, CHROMIUM_PATH } = process.env
  if (!SCENE_BROWSER || !SCENE_URL || !SCENE_SCREENSHOTS) throw Error('Use scene.py worker')
  const context = await chromium.launchPersistentContext(SCENE_BROWSER,
    CHROMIUM_PATH ? { executablePath: CHROMIUM_PATH } : { channel:'chrome' })
  try {
    const page = context.pages()[0] || await context.newPage()
    await page.goto(new URL(route, SCENE_URL).href)
    await check(page)
    await page.screenshot({path:join(SCENE_SCREENSHOTS, Date.now() + '.png')})
  } finally { await context.close() }
}
