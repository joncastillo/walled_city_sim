import { child, tube } from './illustrations'
import { random } from '../../../../engine/objects'
import { cockle, pastedPaper, pasteSmear } from '../pasted-paper'

// A toothpaste maker's bill pasted up beside a dentist's board (after P18): a red headline on white, a blue panel
// with the product's name in three little squares, two printed pictures and small print. The maker is invented.
// Drawn on a field 512 wide.

const serif = '"Noto Serif CJK TC","Source Han Serif TC","PMingLiU",serif'
const hei = '"Noto Sans CJK TC","Microsoft JhengHei",sans-serif'

type C = CanvasRenderingContext2D
function print(c: C, h: number) {
  c.textAlign = 'center'
  c.textBaseline = 'alphabetic'
  c.fillStyle = '#b32018'
  c.font = '900 112px ' + serif
  c.fillText('\u5f37\u9f52\u56fa\u9f66', 256, 148, 440)
  c.font = 'bold 27px ' + hei
  c.fillStyle = '#1f2c6a'
  c.fillText('\u65e9\u665a\u5237\u7259  \u9632\u86c0\u9664\u81ed', 256, 192, 430)
  // The blue panel, a shade out of register with its keyline.
  c.fillStyle = '#1d3580'
  c.fillRect(34, 214, 446, h - 262)
  c.strokeStyle = '#b8c4e888'
  c.lineWidth = 3
  c.strokeRect(46, 224, 422, h - 282)
  for (const [i, ch] of ['\u85e5', '\u7259', '\u818f'].entries()) {
    const x = 70 + i * 130
    c.fillStyle = '#e9d9c6'
    c.fillRect(x, 244, 114, 116)
    c.strokeStyle = '#b32a22'
    c.lineWidth = 5
    c.strokeRect(x + 8, 252, 98, 100)
    c.fillStyle = '#b32a22'
    c.font = '900 76px ' + serif
    c.fillText(ch, x + 57, 329)
  }
  for (const [i, [ground, draw]] of ([['#e3bc4e', child], ['#dfe6e4', tube]] as const).entries()) {
    const x = 62 + i * 204, y = 386
    c.save()
    c.translate(x, y)
    c.beginPath(); c.rect(0, 0, 186, 224); c.clip()
    c.fillStyle = ground
    c.fillRect(0, 0, 186, 224)
    draw(c, serif)
    c.restore()
    c.strokeStyle = '#f2ecdc'
    c.lineWidth = 6
    c.strokeRect(x, y, 186, 224)
  }
  c.fillStyle = '#f2ecdc'
  c.font = 'bold 42px ' + serif
  c.fillText('\u6e05\u6dbc\u8584\u8377 \u5927\u5c0f\u5747\u5099', 256, 668, 400)
  c.font = 'bold 26px ' + hei
  c.fillText('\u5404\u5927\u85e5\u623f\u767e\u8ca8\u516c\u53f8\u5747\u6709\u4ee3\u552e', 256, 714, 400)
  c.font = '22px ' + hei
  c.fillText('\u6c38\u5eb7\u85e5\u5ee0\u88fd\u9020  \u4e5d\u9f8d\u65b0\u84b2\u5d17', 256, 752, 400)
  c.fillStyle = '#b32018'
  c.font = 'bold 24px ' + hei
  c.fillText('\u6bcf\u652f\u6e2f\u5e63\u4e8c\u5143\u4e94\u89d2', 256, h - 17, 400)
}

export function toothpasteBill(width = .29, height = .48, seed = 18) {
  const h = Math.round(512 * height / width)
  const sheet = pastedPaper(width, height, seed, '#ded7c4', c => {
    // The print is laid out 848 deep and fitted to the sheet.
    c.scale(1, h / 848)
    print(c, 848)
    // Sun has bleached it and the wet has drawn the colours down.
    c.fillStyle = 'rgba(214,202,170,.16)'
    c.fillRect(0, 0, 512, 848)
    const r = random(seed + 91)
    for (let i = 0; i < 12; i++) {
      const x = 24 + r() * 464, y = 210 + r() * 340
      const length = 90 + r() * 190
      const run = c.createLinearGradient(x, y, x, y + length)
      run.addColorStop(0, '#f7d69c00')
      run.addColorStop(.32, '#f7d69c24')
      run.addColorStop(1, '#78543108')
      c.strokeStyle = run
      c.lineWidth = 1 + r() * 5
      c.lineCap = 'round'
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x - r() * 6, y + length * .6, x + r() * 3, y + length)
      c.stroke()
    }
  })
  // Only the buckled paper catches a grazing light. The printed ink lies flat.
  sheet.material.bumpMap = cockle(Math.round(h / 2), seed)
  sheet.material.bumpScale = .045
  pasteSmear(sheet, width, height, seed)
  return sheet
}
