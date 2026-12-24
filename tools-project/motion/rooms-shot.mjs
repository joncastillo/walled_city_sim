// A contact sheet of the altar and brush bench people (rooms-stage.ts), one row a view, one column a moment:
// node tools-project/motion/rooms-shot.mjs OUT.jpg who view[,view] second...
// who: w1 w2 w3 at b1 b2 b3 b4 b5. Views: body front side hands lhands high head low.
import { writeFileSync } from 'node:fs'
import { stage } from './open.mjs'

const [out, who, views, ...times] = process.argv.slice(2)
const { page, close, errors } = await stage('', 'rooms-stage.html')
try {
  const data = await page.evaluate(async ([who, views, times]) => {
    const cell = 420, sheet = document.createElement('canvas')
    sheet.width = cell * times.length
    sheet.height = cell * views.length
    const c = sheet.getContext('2d')
    for (const [row, view] of views.entries()) for (const [i, t] of times.entries()) {
      const image = new Image()
      image.src = window.stage.shot(t, who, view)
      await image.decode()
      c.drawImage(image, i * cell, row * cell, cell, cell)
      c.fillStyle = '#ff0'
      c.font = '16px sans-serif'
      c.fillText(who + ' ' + view + ' ' + t + ' s', i * cell + 6, row * cell + 18)
    }
    return sheet.toDataURL('image/jpeg', .9)
  }, [who, views.split(','), times.map(Number)])
  writeFileSync(out, Buffer.from(data.split(',')[1], 'base64'))
  if (errors.length) console.log(errors.slice(0, 5))
} finally {
  await close()
}
