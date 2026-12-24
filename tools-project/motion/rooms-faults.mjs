// Jumps in one of the people in Mei's building over a stretch: the furthest each joint goes in one thirtieth of a
// second, and when. node tools-project/motion/rooms-faults.mjs ROOM KIND [seconds] [nth]
import { stage } from './open.mjs'

const [room, kind, seconds = '60', nth = '0'] = process.argv.slice(2)
const names = ['handL', 'handR', 'elbowL', 'elbowR', 'head', 'hips', 'ankleL', 'ankleR', 'gripL', 'gripR']
const { page, close, errors } = await stage('?room=' + room + '&kind=' + kind + '&nth=' + nth, 'rooms-stage.html')
try {
  const frames = await page.evaluate(([s, n]) => window.stage.track(0, s, n), [+seconds, names])
  names.forEach((name, k) => {
    let worst = 0, at = 0, over = 0
    for (let i = 1; i < frames.length; i++) {
      const step = Math.hypot(...frames[i][k].map((v, a) => v - frames[i - 1][k][a]))
      if (step > (name.startsWith('grip') ? .07 : .05)) over++
      if (step > worst) worst = step, at = i / 30
    }
    console.log(name.padEnd(7), worst.toFixed(3), 'm at', at.toFixed(2), 's,', over, 'frames over')
  })
  if (errors.length) console.log(errors.slice(0, 5).join('\n'))
} finally {
  await close()
}
