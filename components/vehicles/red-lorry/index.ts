import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { chrome, finish, lamp, lettering, paint, trim, vehicle } from '../kit'
import { boxBody } from '../kit/box-body'
import { lorryCab, lorryFrame } from '../kit/cab'

const RED = '#a8291f'

// White brush characters on the red hood, chalked by sun and streaked from the roof gutter.
function headboard() {
  const map = canvasMap(1024, 320, c => {
    const r = random(57)
    c.fillStyle = RED; c.fillRect(0, 0, 1024, 320)
    c.strokeStyle = '#e9e2cf'; c.lineWidth = 9; c.strokeRect(22, 22, 980, 276)
    c.fillStyle = '#f0ebdc'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = '700 232px "SignBrushEstate", "KaiTi", "Noto Serif CJK TC", serif'
    c.fillText('\u904b', 300, 168); c.fillText('\u6cf0', 724, 168)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = i % 3 ? 'rgba(168,41,31,.55)' : 'rgba(70,42,24,.45)'
      c.fillRect(r() * 1024, r() * 320, 1 + r() * r() * 9, 1 + r() * 3)
    }
    for (let i = 0; i < 60; i++) {
      const x = r() * 1024, y = r() * 60, long = 40 + r() * 190
      const run = c.createLinearGradient(0, y, 0, y + long)
      run.addColorStop(0, 'rgba(64,44,26,.38)'); run.addColorStop(1, 'rgba(64,44,26,0)')
      c.fillStyle = run; c.fillRect(x, y, 2 + r() * 6, long)
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: .5, metalness: .1 })
}

// The red box lorry with a headboard over its cab, copied from the 1980s road photograph (P06 in the scene database).
// The two characters cannot be read there, so these are invented, as are the firm, the plate and the maker's badge.
// Metres; nose toward +x, centred, tyres standing on y 0.
export function redLorry(number = 'CK 4072') {
  const v = vehicle(), nose = 2.95, rear = -2.95
  const { back } = lorryCab(v, RED, nose, number)
  const axle = -1.75, front = back - .1
  lorryFrame(v, rear, back + .5, axle, number)
  boxBody(v, rear, front, '#bdb8a4', 'redlorry', (c, w, h) => {
    c.fillStyle = '#8d2118'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = '900 ' + h * .5 + 'px "SignBrush","Noto Serif CJK TC",serif'
    c.fillText('\u904b\u6cf0\u8ca8\u904b', w / 2, h * .34)
    c.font = 'bold ' + h * .17 + 'px Arial'
    c.fillText('WAN TAI GOODS TRANSPORT', w / 2, h * .72)
    c.fillText('TEL 3-829164', w / 2, h * .91)
  })
  // The hood over the cab roof: bowed in plan, its edges rolled, sitting on two short feet above the gutter.
  const skin = paint(RED), deep = .2, half = .8, start = back + .12, face = nose - .44 - deep
  const plan = new T.Shape()
  plan.moveTo(start, -half)
  plan.lineTo(face, -half)
  plan.quadraticCurveTo(face + deep, -half, face + deep, -half + .2)
  plan.lineTo(face + deep, half - .2)
  plan.quadraticCurveTo(face + deep, half, face, half)
  plan.lineTo(start, half)
  plan.closePath()
  v.add(new T.ExtrudeGeometry(plan, { depth: .42, bevelThickness: .05, bevelSize: .04, bevelOffset: -.04, bevelSegments: 4, curveSegments: 10 })
    .rotateX(-Math.PI / 2), skin, 0, 2.44, 0)
  for (const s of [-1, 1]) for (const x of [start + .15, face - .05]) v.box(trim(), x, 2.37, s * (half - .14), .12, .09, .07, .012)
  const board = new T.PlaneGeometry(1.14, .36)
  board.userData.keepUV = true
  v.add(board, headboard(), face + deep + .006, 2.65, 0, 0, Math.PI / 2)
  for (const s of [-1, 0, 1]) lamp(v, '#c2761d', face + .08, 2.945, s * .55, .028, true)
  // Maker's lettering under the screen, the firm's name on each door and a tail bar with a towing eye.
  lettering(v, 'redmaker', nose + .014, 1.31, 0, .9, .1, Math.PI / 2, (c, w, h) => {
    c.fillStyle = '#d9d6c8'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = '700 ' + h * .82 + 'px Arial'; c.fillText('MITSUBISHI', w / 2, h / 2)
  })
  for (const s of [-1, 1]) lettering(v, 'reddoor' + s, back + .85, 1.12, s * .945, .78, .34, s > 0 ? 0 : Math.PI, (c, w, h) => {
    c.fillStyle = '#eee8d6'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = '900 ' + h * .46 + 'px "SignBrush","Noto Serif CJK TC",serif'
    c.fillText('\u904b\u6cf0\u8ca8\u904b', w / 2, h * .32)
    c.font = 'bold ' + h * .2 + 'px Arial'
    c.fillText('G.V.W. 5.5t', w / 2, h * .68); c.fillText('WAN TAI  3-829164', w / 2, h * .9)
  })
  // Exhaust along the near chassis rail, and the fuel filler's chrome cap.
  v.rod(finish('#3a2a20', .8, .4), [rear - .05, .44, -.45], [axle + 1.4, .44, -.45], .045, 12)
  v.rod(chrome(), [front - .45, .74, .68], [front - .45, .79, .68], .05, 12)
  // Road spray caked on the mud flaps, the box's lower rail and the step under each door.
  const mud = finish('#6b5c43', 1)
  const r = random(58)
  for (let i = 0; i < 160; i++) {
    const s = i % 2 ? 1 : -1, low = i % 4 < 2
    v.box(mud, low ? axle - .56 - .018 : rear + r() * (front - rear), low ? .19 + r() * r() * .3 : .83 + r() * r() * .07,
      s * (low ? .55 + r() * .42 : 1.043), low ? .006 : .012 + r() * .05, .008 + r() * .025, low ? .012 + r() * .05 : .004)
  }
  return v.done(6.1, 2.1)
}
