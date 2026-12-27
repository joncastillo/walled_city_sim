import * as T from 'three'
import { pastedPaper, pasteSmear } from '../pasted-paper'

// A toothpaste maker's bill pasted up beside a dentist's board (after P18): a red headline on white, a blue panel
// with the product's name in three little squares, two printed pictures and small print. The maker is invented.
// Drawn on a field 512 wide.

const serif = '"Noto Serif CJK TC","Source Han Serif TC","PMingLiU",serif'
const hei = '"Noto Sans CJK TC","Microsoft JhengHei",sans-serif'

type C = CanvasRenderingContext2D
const oval = (c: C, x: number, y: number, rx: number, ry: number, color: string, turn = 0) => {
  c.fillStyle = color
  c.beginPath()
  c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2)
  c.fill()
}

// A round-faced child biting an apple, in the flat shaded manner of cheap colour printing.
function child(c: C) {
  oval(c, 92, 205, 82, 56, '#c2342a')
  c.fillStyle = '#e9b48c'
  c.fillRect(78, 132, 30, 30)
  oval(c, 92, 94, 56, 60, '#efc09a')
  // Bowl-cut hair and ears.
  c.fillStyle = '#1d1512'
  c.beginPath()
  c.moveTo(32, 104)
  c.bezierCurveTo(22, 22, 70, 18, 96, 22)
  c.bezierCurveTo(148, 24, 162, 62, 152, 106)
  c.bezierCurveTo(146, 82, 138, 64, 128, 62)
  c.lineTo(58, 66)
  c.bezierCurveTo(46, 72, 40, 86, 32, 104)
  c.fill()
  for (const x of [36, 148]) oval(c, x, 108, 8, 13, '#e3a47e')
  for (const x of [72, 114]) { oval(c, x, 92, 7, 8, '#241812'); oval(c, x + 2, 89, 2.2, 2.2, '#ffffff') }
  for (const x of [60, 126]) oval(c, x, 112, 13, 8, '#e0826a70')
  // A wide mouth full of teeth.
  c.fillStyle = '#8e2420'
  c.beginPath()
  c.moveTo(66, 118)
  c.quadraticCurveTo(94, 162, 122, 116)
  c.quadraticCurveTo(94, 126, 66, 118)
  c.fill()
  c.fillStyle = '#fbf6e8'
  c.beginPath()
  c.moveTo(70, 120)
  c.quadraticCurveTo(94, 128, 118, 119)
  c.lineTo(112, 129)
  c.quadraticCurveTo(94, 136, 76, 129)
  c.fill()
  // The apple held up in one hand.
  oval(c, 148, 156, 30, 30, '#b8241c')
  oval(c, 139, 147, 9, 7, '#ff9a80b0', -.6)
  c.strokeStyle = '#3c5a20'
  c.lineWidth = 5
  c.beginPath(); c.moveTo(148, 128); c.quadraticCurveTo(152, 116, 164, 112); c.stroke()
  for (let i = 0; i < 4; i++) oval(c, 132 + i * 10, 184, 7, 13, '#efc09a', .3)
}

// The tube and a loaded brush.
function tube(c: C) {
  c.save()
  c.translate(96, 108)
  c.rotate(-.62)
  c.fillStyle = '#f1efe6'
  c.beginPath()
  c.moveTo(-88, -20); c.lineTo(58, -30); c.lineTo(72, -10); c.lineTo(72, 10); c.lineTo(58, 30); c.lineTo(-88, 20)
  c.fill()
  c.fillStyle = '#b32a22'
  c.fillRect(-64, -23, 90, 46)
  c.fillStyle = '#ffffff'
  c.font = 'bold 34px ' + serif
  c.textAlign = 'center'
  c.fillText('固齒', -19, 12)
  c.fillStyle = '#9aa0a2'
  c.fillRect(72, -12, 24, 24)
  for (let x = -90; x < -76; x += 4) { c.fillStyle = '#9aa0a2'; c.fillRect(x, -20, 2, 40) }
  c.restore()
  c.save()
  c.translate(96, 186)
  c.rotate(-.08)
  c.fillStyle = '#2f7d6a'
  c.beginPath(); c.roundRect(-78, 8, 160, 13, 6); c.fill()
  c.fillStyle = '#f7f4ea'
  for (let x = -76; x < -20; x += 5) c.fillRect(x, -12, 3.4, 21)
  c.strokeStyle = '#ffffff'
  c.lineWidth = 9
  c.lineCap = 'round'
  c.beginPath(); c.moveTo(-74, -16); c.bezierCurveTo(-56, -30, -44, -6, -24, -20); c.stroke()
  c.restore()
}

function print(c: C, h: number) {
  c.textAlign = 'center'
  c.textBaseline = 'alphabetic'
  c.fillStyle = '#b32018'
  c.font = '900 112px ' + serif
  c.fillText('強齒固齦', 256, 148, 440)
  c.font = 'bold 27px ' + hei
  c.fillStyle = '#1f2c6a'
  c.fillText('早晚刷牙  防蛀除臭', 256, 192, 430)
  // The blue panel, a shade out of register with its keyline.
  c.fillStyle = '#1d3580'
  c.fillRect(34, 214, 446, h - 262)
  c.strokeStyle = '#b8c4e888'
  c.lineWidth = 3
  c.strokeRect(46, 224, 422, h - 282)
  for (const [i, ch] of ['藥', '牙', '膏'].entries()) {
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
    draw(c)
    c.restore()
    c.strokeStyle = '#f2ecdc'
    c.lineWidth = 6
    c.strokeRect(x, y, 186, 224)
  }
  c.fillStyle = '#f2ecdc'
  c.font = 'bold 42px ' + serif
  c.fillText('清涼薄荷 大小均備', 256, 668, 400)
  c.font = 'bold 26px ' + hei
  c.fillText('各大藥房百貨公司均有代售', 256, 714, 400)
  c.font = '22px ' + hei
  c.fillText('永康藥廠製造  九龍新蒲崗', 256, 752, 400)
  c.fillStyle = '#b32018'
  c.font = 'bold 24px ' + hei
  c.fillText('每支港幣二元五角', 256, h - 17, 400)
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
    for (let i = 0; i < 14; i++) {
      c.fillStyle = 'rgba(96,66,30,.07)'
      c.fillRect(20 + (i * 137 % 470), 40 + (i * 59 % 400), 3 + i % 5 * 2, 160 + i * 23 % 280)
    }
  })
  pasteSmear(sheet, width, height, seed)
  return sheet
}
