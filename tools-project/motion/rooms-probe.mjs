// Run a snippet in the stage of rooms-stage.ts: node tools-project/motion/rooms-probe.mjs ROOM KIND 'CODE' [nth]
import { stage } from './open.mjs'

const [room, kind, code, nth = '0'] = process.argv.slice(2)
const { page, close, errors } = await stage('?room=' + room + '&kind=' + kind + '&nth=' + nth, 'rooms-stage.html')
try {
  console.log(JSON.stringify(await page.evaluate(code)))
  if (errors.length) console.log(errors.slice(0, 5).join('\n'))
} finally {
  await close()
}
