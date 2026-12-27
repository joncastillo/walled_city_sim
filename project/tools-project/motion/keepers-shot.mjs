// A contact sheet of one of the people on keepers-stage.ts, one row a view, one column a moment:
// node tools-project/motion/keepers-shot.mjs OUT.jpg washer|keeper|stoop|child view[,view] second...
import { writeFileSync } from 'node:fs'
import { stage } from './open.mjs'

const [out, who, views, ...times] = process.argv.slice(2)
const { page, close, errors } = await stage('?who=' + who, 'keepers-stage.html')
try {
  const data = await page.evaluate(([times, views]) => window.stage.sheet(times, views), [times.map(Number), views.split(',')])
  writeFileSync(out, Buffer.from(data.split(',')[1], 'base64'))
  if (errors.length) console.log(errors.slice(0, 5))
} finally {
  await close()
}
