// Contact sheets of one of the people in Mei's building (rooms-stage.ts).
// node tools-project/motion/rooms-shot.mjs ROOM KIND OUT.jpg TIME,TIME,... [VIEW,VIEW] [cell px] [nth]
import { writeFileSync } from 'node:fs'
import { stage } from './open.mjs'

const [room, kind, out, times, views = 'front,side', cell = '400', nth = '0', near = '1.6'] = process.argv.slice(2)
const { page, close, errors } = await stage('?room=' + room + '&kind=' + kind + '&nth=' + nth + '&near=' + near, 'rooms-stage.html')
try {
  await page.evaluate(n => window.stage.size(n), +cell)
  const data = await page.evaluate(([t, v, c]) => window.stage.sheetOf(t, v, c), [times.split(',').map(Number), views.split(','), +cell])
  writeFileSync(out, Buffer.from(data.split(',')[1], 'base64'))
  if (errors.length) console.log(errors.slice(0, 5).join('\n'))
} finally {
  await close()
}
