// Look at the room people (clinic-stage.ts): node tools-project/motion/rooms.mjs SPEC.json OUT_FOLDER
// SPEC is a list of [name, room, time, view]; view is {position, target, fov} in the room's own metres.
// A time list gives a contact sheet. node rooms.mjs --probe room from to step OUT.json writes joint places.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { stage } from './open.mjs'

const args = process.argv.slice(2)
const { page, close, errors } = await stage('', 'clinic-stage.html')
try {
  if (args[0] === '--probe') {
    const [, room, from, to, step, out] = args, frames = []
    for (let t = +from; t < +to; t += +step) frames.push(await page.evaluate(([room, t]) => window.stage.probe(room, t), [room, t]))
    writeFileSync(out, JSON.stringify(frames))
  } else {
    const [spec, out] = args
    mkdirSync(out, { recursive: true })
    for (const [name, room, time, view] of JSON.parse(readFileSync(spec, 'utf8'))) {
      const times = [time].flat()
      const dir = out + '/' + name + '.frames'
      if (times.length > 1) mkdirSync(dir, { recursive: true })
      for (const [i, t] of times.entries()) {
        const data = await page.evaluate(([room, t, view, label]) => window.stage.shot(room, t, view, label), [room, t, view, name + '  ' + t.toFixed(1) + ' s'])
        writeFileSync(times.length > 1 ? dir + '/' + String(i).padStart(3, '0') + '.jpg' : out + '/' + name + '.jpg', Buffer.from(data.split(',')[1], 'base64'))
      }
      if (times.length > 1) {
        const across = Math.ceil(Math.sqrt(times.length))
        execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', dir + '/%03d.jpg', '-vf', `scale=500:500,tile=${across}x${Math.ceil(times.length / across)}`, '-frames:v', '1', out + '/' + name + '.jpg'])
        rmSync(dir, { recursive: true })
      }
    }
  }
  if (errors.length) console.log('page errors:', [...new Set(errors)].slice(0, 6).join('\n'))
} finally {
  await close()
}
