import * as T from 'three'
import { random } from '../../../engine/objects'
import { drips, finish, lettering, rubber, vehicle, type Vehicle } from '../kit'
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
  const mid = (front + rear) / 2, long = front - rear
  for (const s of [-1, 1]) {
    wear(v, mid, s, long)
    // A lamp and flap hanger behind the rear wheels.
    v.box(rubber(), axle - .56, .62, s * .76, .06, .08, .5, .01)
  }
  drips(v, nose - .9, .1, .6)
  drips(v, -.1, -.05, .34)
  return v.done(6.1, 2.1)
}

// Years of loading on the side panels: rust weeping from the top rail, scrapes where it has brushed walls and
// posts, road dust thrown up from below and a patch over one old hole.
function wear(v: Vehicle, mid: number, s: number, long: number) {
  lettering(v, 'boxwear' + s, mid, 1.84, s * 1.0365, long - .14, 1.84, s > 0 ? 0 : Math.PI, (c, w, h) => {
    const r = random(s > 0 ? 71 : 72)
    for (let i = 0; i < 46; i++) {
      const x = r() * w, y = r() < .7 ? r() * h * .05 : h * (.3 + r() * .55), long = h * (.05 + r() * r() * .4)
      const run = c.createLinearGradient(0, y, 0, y + long)
      run.addColorStop(0, 'rgba(116,58,24,' + (.25 + r() * .45) + ')'); run.addColorStop(1, 'rgba(116,58,24,0)')
      c.fillStyle = run; c.fillRect(x, y, 1.5 + r() * 5, long)
    }
    c.lineCap = 'round'
    for (let i = 0; i < 70; i++) {
      const x = r() * w, y = h * (.55 + r() * .4), across = 8 + r() * r() * 110
      c.strokeStyle = i % 3 ? 'rgba(70,66,58,.35)' : 'rgba(120,70,40,.45)'; c.lineWidth = .7 + r() * 1.8
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + across, y + (r() - .5) * 9); c.stroke()
    }
    const dust = c.createLinearGradient(0, h, 0, h * .58)
    dust.addColorStop(0, 'rgba(92,76,52,.55)'); dust.addColorStop(1, 'rgba(92,76,52,0)')
    c.fillStyle = dust; c.fillRect(0, h * .58, w, h * .42)
    for (let i = 0; i < 1100; i++) {
      c.fillStyle = 'rgba(78,62,42,' + (.15 + r() * .35) + ')'
      c.fillRect(r() * w, h - r() * r() * h * .5, 1 + r() * r() * 5, 1 + r() * 3)
    }
    const px = w * (s > 0 ? .8 : .12), py = h * .62
    c.fillStyle = 'rgba(190,186,172,.9)'; c.fillRect(px, py, w * .07, h * .14)
    c.fillStyle = 'rgba(60,56,48,.8)'
    for (const [dx, dy] of [[.06, .08], [.94, .08], [.06, .92], [.94, .92]]) c.fillRect(px + dx * w * .07 - 2, py + dy * h * .14 - 2, 4, 4)
  })
}
