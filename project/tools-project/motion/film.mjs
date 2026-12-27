// Film stretches of the salon loop up close: node tools-project/motion/film.mjs OUT.mp4 [start seconds]... [--views body,hands]
// Each pair of numbers is a start time and a length in seconds. --sheet makes a JPG contact sheet instead.
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { stage } from './open.mjs'

const args = process.argv.slice(2), out = args.shift()
const option = (name, value) => { const i = args.indexOf(name); return i < 0 ? value : args.splice(i, 2)[1] }
const which = option('--stage', ''), views = option('--views', which ? 'front,table' : 'body,hands').split(','), fps = +option('--fps', 15)
const spans = []
for (let i = 0; i < args.length; i += 2) spans.push([+args[i], +args[i + 1]])
const dir = out + '.frames'
rmSync(dir, { recursive: true, force: true })
mkdirSync(dir, { recursive: true })
const { page, close } = await stage('', which ? which + '-stage.html' : 'stage.html')
try {
  let n = 0
  for (const [start, seconds] of spans) for (let k = 0; k < Math.round(seconds * fps); k++) {
    const t = start + k / fps
    const data = await page.evaluate(([t, views]) => window.stage.pair(t, 'loop ' + t.toFixed(1) + ' s  ' + window.stage.name(t), views), [t, views])
    writeFileSync(dir + '/' + String(n++).padStart(5, '0') + '.jpg', Buffer.from(data.split(',')[1], 'base64'))
  }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', dir + '/%05d.jpg',
    ...(out.endsWith('.jpg') ? ['-vf', 'tile=3x' + Math.ceil(n / 3), '-frames:v', '1'] : ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '25']), out])
} finally {
  rmSync(dir, { recursive: true, force: true })
  await close()
}
