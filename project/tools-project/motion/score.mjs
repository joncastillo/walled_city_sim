// Score the salon's motion: node tools-project/motion/score.mjs OUT_FOLDER [--strips] [--low]
// Samples the whole loop at 30 Hz in one headless browser, lists the worst frame of each measurable fault and,
// with --strips, draws a frame strip of every action for a person or an independent checker to judge.
// --clips also films every action; --dump keeps every sampled frame.
// Run it again after every new or changed clip. CHROMIUM_PATH picks a browser where Chrome is missing.
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { score } from './faults.mjs'

const out = process.argv[2] ?? '.local/tmp/motion/score'
const flags = process.argv.slice(3)
mkdirSync(out, { recursive: true })
const server = await createServer({ cacheDir: '.local/tmp/vite', server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, logLevel: 'error' })
let browser
try {
  await server.listen()
  browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: 'chrome', args: ['--enable-gpu', '--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'] })
  const page = await browser.newPage({ viewport: { width: 400, height: 400 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  await page.goto(server.resolvedUrls.local[0] + 'tools-project/motion/stage.html' + (flags.includes('--low') ? '?low' : ''), { timeout: 180000 })
  await page.waitForFunction(() => window.stage || window.stageError, null, { timeout: 180000, polling: 200 })
  const failed = await page.evaluate(() => window.stageError)
  if (failed) throw Error(failed + errors.join('\n'))
  const { duration, beats, targets } = await page.evaluate(() => (({ duration, beats, targets }) => ({ duration, beats, targets }))(window.stage))
  const total = Math.round(duration * 30), frames = []
  for (let from = 0; from < total; from += 600) frames.push(...await page.evaluate(([from, to]) =>
    Array.from({ length: to - from }, (_, i) => window.stage.sample((from + i) / 30)), [from, Math.min(total, from + 600)]))
  if (flags.includes('--dump')) writeFileSync(out + '/frames.json', JSON.stringify(frames))
  const result = { duration, beats, ...score({ frames, beats, targets }) }
  writeFileSync(out + '/score.json', JSON.stringify(result, null, 1))
  console.log('loop', duration.toFixed(1), 's,', beats.length, 'actions,', result.faults.length, 'faults, seam', result.seam, 'm')
  for (const f of result.faults.slice(0, 40)) console.log([f.action, f.fault, f.where, f.value + ' > ' + f.limit, 'at ' + f.at + 's', f.frames + ' frames'].join(' | '))
  if (flags.includes('--strips')) {
    for (const [i, beat] of beats.entries()) {
      const data = await page.evaluate(([start, seconds, title]) => window.stage.strip(start, seconds, title), [beat.start, beat.seconds, i + 1 + '. ' + beat.name + ' (' + beat.seconds.toFixed(1) + ' s)'])
      writeFileSync(out + '/strip-' + String(i + 1).padStart(2, '0') + '.jpg', Buffer.from(data.split(',')[1], 'base64'))
    }
  }
  if (flags.includes('--clips')) {
    // A short film of every action, 10 frames a second. Needs ffmpeg on the path.
    mkdirSync(out + '/frames', { recursive: true })
    for (const [i, beat] of beats.entries()) {
      const name = String(i + 1).padStart(2, '0'), count = Math.round(beat.seconds * 10)
      for (let k = 0; k < count; k++) {
        const data = await page.evaluate(([t, title]) => window.stage.pair(t, title), [beat.start + k / 10, i + 1 + '. ' + beat.name + '  ' + (k / 10).toFixed(1) + ' s'])
        writeFileSync(out + '/frames/' + String(k).padStart(4, '0') + '.jpg', Buffer.from(data.split(',')[1], 'base64'))
      }
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '10', '-i', out + '/frames/%04d.jpg', '-frames:v', String(count), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '27', out + '/clip-' + name + '.mp4'])
    }
    rmSync(out + '/frames', { recursive: true, force: true })
  }
  if (errors.length) console.log('page errors:', [...new Set(errors)].slice(0, 8).join('\n'))
} finally {
  await browser?.close()
  await server.close()
}
