// node tools-project/make-ready.mjs [dist] : opens the finished build as a phone, lets it build the whole street, and
// writes that into dist/ready as pieces that a phone loads instead of building anything (engine/ready-made/).
// CHROMIUM_PATH names the browser, as in the other checks. MAKE adds to the address: '&trim=off' keeps every triangle.
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { promisify } from 'node:util'
import { gzip } from 'node:zlib'
import { chromium, devices } from 'playwright'
import { preview } from 'vite'

const press = promisify(gzip)
const dist = process.argv[2] ?? 'dist', folder = dist + '/ready', began = Date.now()
const said = what => console.log(((Date.now() - began) / 1000).toFixed(0) + ' s: ' + what)
const server = await preview({ build: { outDir: dist }, preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const args = (process.env.CHROME_ARGS || (process.platform === 'darwin' ? '--use-angle=metal' : '')).split(' ').filter(Boolean)
const path = process.env.CHROMIUM_PATH
const browser = await chromium.launch(path ? { executablePath: path, args } : { channel: 'chrome', args })
try {
  const { defaultBrowserType, ...phone } = devices['iPhone 14 Pro Max']
  const page = await browser.newPage(phone), errors = []
  page.on('console', message => { if (message.text().startsWith('making: ')) said(message.text().slice(8)) })
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port + '/play?safe=1&make' + (process.env.MAKE ?? ''), { waitUntil: 'commit' })
  const failed = new Promise((_, stop) => page.on('console', message => {
    if (message.type() === 'error' && !message.text().startsWith('Failed to load')) stop(Error('The page stopped: ' + message.text()))
  }))
  await Promise.race([failed, page.waitForFunction(() => window.kowloonMake, null, { timeout: 600000, polling: 500 })])
  // The far road hangs up its pictures and models as they arrive.
  await page.waitForLoadState('networkidle')
  // Drawing would only slow the work.
  await page.evaluate(() => { window.requestAnimationFrame = () => 0 })
  said('the street stands')
  const { world, report, names } = await page.evaluate(async () => {
    const { world, files, report } = await window.kowloonMake()
    window.readyFiles = files
    return { world, report, names: [...files.keys()] }
  })
  said(names.length + ' files made')
  rmSync(folder, { recursive: true, force: true })
  mkdirSync(folder, { recursive: true })
  let sent = 0
  const waiting = [...names]
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let name = waiting.pop(); name; name = waiting.pop()) {
      const text = await page.evaluate(name => new Promise(resolve => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result.split(',')[1])
        reader.readAsDataURL(window.readyFiles.get(name))
      }), name)
      const packed = await press(Buffer.from(text, 'base64'))
      sent += packed.length
      writeFileSync(folder + '/' + name + '.bin', packed)
    }
  }))
  writeFileSync(folder + '/phone.json', JSON.stringify(world))
  if (errors.length) throw Error('The page stopped: ' + errors[0])
  const mb = world.pieces.reduce((sum, piece) => sum + piece.mb, 0), meshes = world.pieces.reduce((sum, piece) => sum + piece.meshes, 0)
  said(`${world.pieces.length} pieces, ${mb.toFixed(0)} MB, ` +
    `${(sent / 1e6).toFixed(0)} MB to download, ${meshes} meshes, in ${readdirSync(folder).length} files`)
  console.log(JSON.stringify(report, null, 1))
} finally {
  await browser.close()
  await server.close()
}
