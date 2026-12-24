import { vehicle } from '../kit'
import { boxBody } from '../kit/box-body'
import { lorryCab, lorryFrame } from '../kit/cab'

// A 1980s box delivery lorry, 5.9 long, 2.05 wide, 2.9 high: ribbed van body with a rear roll door.
// The firm's name is invented.
export function boxLorry(color = '#35604f', number = 'BM 6184') {
  const v = vehicle(), nose = 2.95, rear = -2.95
  const { back } = lorryCab(v, color, nose, number)
  const axle = -1.75, front = back - .1
  lorryFrame(v, rear, back + .5, axle, number)
  boxBody(v, rear, front, '#cfc9b4', 'box' + color, (c, w, h) => {
    c.fillStyle = '#8d2118'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = '900 ' + h * .5 + 'px "SignBrush","Noto Serif CJK TC",serif'
    c.fillText('\u6c38\u5229\u904b\u8f38', w / 2, h * .34)
    c.font = 'bold ' + h * .19 + 'px Arial'
    c.fillText('WING LEE TRANSPORT CO.', w / 2, h * .72)
    c.fillStyle = '#274433'
    c.fillText('TEL 3-824617', w / 2, h * .91)
  })
  return v.done(6.1, 2.1)
}
