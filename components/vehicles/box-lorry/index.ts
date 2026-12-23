import { chrome, finish, lettering, paint, trim, vehicle } from '../kit'
import { lorryCab, lorryFrame } from '../kit/cab'

// A 1980s box delivery lorry, 5.9 long, 2.05 wide, 2.9 high: ribbed van body with a rear roll door.
// The firm's name is invented.
export function boxLorry(color = '#35604f', number = 'BM 6184') {
  const v = vehicle(), nose = 2.95, rear = -2.95
  const { back } = lorryCab(v, color, nose, number)
  const axle = -1.75, front = back - .1, long = front - rear, mid = (front + rear) / 2
  lorryFrame(v, rear, back + .5, axle, number)
  const panel = paint('#cfc9b4'), rail = finish('#8d908a', .45, .6)
  v.box(panel, mid, 1.84, 0, long, 1.98, 2.02, .035)
  for (const s of [-1, 1]) {
    for (let x = rear + .2; x < front - .1; x += .34) v.box(panel, x, 1.84, s * 1.016, .045, 1.86, .018, .008)
    for (const y of [.87, 2.82]) v.box(rail, mid, y, s * 1.022, long + .03, .08, .036, .012)
    for (const x of [rear + .03, front - .03]) v.box(rail, x, 1.84, s * 1.0, .09, 2.02, .08, .02)
    // Side under-run rails between the axles.
    for (const y of [.52, .7]) v.box(rail, .1, y, s * .9, 1.9, .06, .03, .01)
    for (const x of [-.8, 1]) v.box(trim(), x, .66, s * .86, .04, .36, .04)
    for (let k = 0; k < 5; k++) v.box(finish(k % 2 ? '#c9331d' : '#d8d4c4', .3), rear + .25 + k * .1, .93, s * 1.042, .1, .05, .006)
    lettering(v, 'box' + color + s, mid, 1.9, s * 1.034, 2.9, .9, s > 0 ? 0 : Math.PI, (c, w, h) => {
      c.fillStyle = '#8d2118'; c.textAlign = 'center'; c.textBaseline = 'middle'
      c.font = '900 ' + h * .5 + 'px "SignBrush","Noto Serif CJK TC",serif'
      c.fillText('\u6c38\u5229\u904b\u8f38', w / 2, h * .34)
      c.font = 'bold ' + h * .19 + 'px Arial'
      c.fillText('WING LEE TRANSPORT CO.', w / 2, h * .72)
      c.fillStyle = '#274433'
      c.fillText('TEL 3-824617', w / 2, h * .91)
    })
  }
  // Rear frame, roll door slats, lock bar and step.
  v.box(rail, rear - .012, 2.79, 0, .05, .12, 1.98, .01)
  for (const s of [-1, 1]) v.box(rail, rear - .012, 1.82, s * .95, .05, 1.96, .09, .01)
  for (let y = .96; y < 2.7; y += .115) v.box(rail, rear - .008, y + .05, 0, .022, .098, 1.8, .009)
  v.box(trim(), rear - .03, 1.06, 0, .03, .05, .5, .01)
  v.box(chrome(), rear - .045, 1.06, .2, .03, .09, .06, .012)
  v.box(rail, rear - .07, .78, 0, .16, .05, 1.5, .012)
  // Roof seam and cab to body gap seals.
  for (let x = rear + .5; x < front - .2; x += .9) v.box(rail, x, 2.835, 0, .04, .016, 1.92)
  return v.done(6.1, 2.1)
}
