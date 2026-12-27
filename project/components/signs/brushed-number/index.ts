// A floor number brushed on a wall in oil paint by hand: each stroke is laid down hair by hair, so no printed
// face is used. The brush loads heavy where it lands, runs dry where it lifts, and leaves ridges that catch the light.
import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

type Stroke = [number, number][]
// Each mark's width and strokes, in a box one unit high with y downward, in the order a painter writes them.
const marks: Record<string, [number, Stroke[]]> = {
  '0': [.58, [[[.3, .02], [.09, .19], [.04, .55], [.13, .89], [.31, .99], [.51, .83], [.57, .45], [.48, .11], [.25, .04]]]],
  '1': [.34, [[[.04, .2], [.25, .02]], [[.25, .02], [.27, .5], [.25, 1]]]],
  '2': [.58, [[[.05, .24], [.15, .06], [.35, .01], [.53, .13], [.51, .32], [.32, .59], [.05, .96]], [[.05, .96], [.3, .93], [.6, .95]]]],
  '3': [.56, [[[.06, .09], [.31, .01], [.53, .13], [.48, .34], [.21, .47]], [[.21, .47], [.49, .55], [.57, .75], [.4, .96], [.04, .91]]]],
  '4': [.62, [[[.42, .02], [.21, .36], [.03, .67]], [[.03, .67], [.3, .66], [.62, .63]], [[.45, .24], [.44, .6], [.43, 1]]]],
  '5': [.56, [[[.13, .04], [.09, .25], [.08, .47]], [[.08, .47], [.34, .39], [.54, .56], [.53, .81], [.32, .97], [.04, .91]], [[.12, .04], [.3, .05], [.52, .02]]]],
  '6': [.57, [[[.47, .02], [.21, .23], [.07, .55], [.09, .82], [.28, .98], [.49, .89], [.54, .66], [.39, .52], [.11, .63]]]],
  '7': [.58, [[[.03, .08], [.3, .04], [.57, .04]], [[.57, .04], [.37, .43], [.22, 1]]]],
  '8': [.56, [[[.31, .47], [.11, .3], [.16, .08], [.37, .02], [.51, .16], [.44, .36], [.31, .47]], [[.31, .47], [.1, .62], [.07, .85], [.29, .99], [.51, .89], [.53, .66], [.31, .47]]]],
  '9': [.56, [[[.51, .21], [.33, .03], [.12, .11], [.06, .34], [.22, .5], [.43, .44], [.52, .2]], [[.52, .18], [.52, .56], [.42, .99]]]],
  '/': [.42, [[[.4, -.03], [.23, .5], [.04, 1.05]]]],
  'F': [.52, [[[.1, .02], [.1, .5], [.08, 1]], [[.05, .05], [.28, .04], [.53, .01]], [[.11, .5], [.27, .49], [.45, .47]]]],
}

const wide = 512, high = 320

// The painted strokes of 'text'; with 'relief' the same strokes as heights, white on black.
function brush(c: CanvasRenderingContext2D, text: string, seed: number, relief: boolean) {
  const r = random(seed)
  if (relief) { c.fillStyle = '#000'; c.fillRect(0, 0, wide, high) }
  const gap = .15, total = [...text].reduce((a, m) => a + marks[m][0] + gap, -gap)
  const unit = Math.min(200, (wide - 56) / total), thick = unit * .125
  let left = (wide - total * unit) / 2
  const ends: [number, number][] = []
  c.lineCap = 'round'
  c.lineJoin = 'round'
  for (const mark of text) {
    const [across, strokes] = marks[mark]
    // No two marks stand quite level or upright.
    const top = (high - unit) / 2 + (r() - .5) * 14, lean = (r() - .5) * .07
    for (const stroke of strokes) {
      const curve = new T.CatmullRomCurve3(stroke.map(([x, y]) => new T.Vector3(left + (x + (.5 - y) * lean) * unit + (r() - .5) * 5, top + y * unit + (r() - .5) * 5, 0)), false, 'centripetal')
      const path = curve.getSpacedPoints(48)
      const side = path.map((_, i) => { const t = curve.getTangentAt(i / 48); return [-t.y, t.x] })
      const line = (offset: number, until: number, width: number, style: string) => {
        c.strokeStyle = style
        c.lineWidth = width
        c.beginPath()
        for (let i = 0; i <= until; i++) {
          const press = 1.08 - .24 * i / 48
          const x = path[i].x + side[i][0] * offset * press, y = path[i].y + side[i][1] * offset * press
          i ? c.lineTo(x, y) : c.moveTo(x, y)
        }
        c.stroke()
      }
      line(0, 42, thick * .66, relief ? '#6a6a6a' : 'rgba(134,30,20,.92)')
      const hairs = 17
      for (let k = 0; k < hairs; k++) {
        const offset = ((k + .5) / hairs - .5) * thick + (r() - .5) * 2
        // The outer hairs run dry first.
        const until = Math.round(48 - r() ** 2 * (k < 3 || k > hairs - 4 ? 15 : 6))
        const shade = r()
        line(offset, until, 1.2 + r() * 1.8, relief
          ? `rgba(${shade < .5 ? '40,40,40' : '215,215,215'},.6)`
          : `rgba(${104 + Math.round(shade * 66)},${20 + Math.round(shade * 18)},${14 + Math.round(shade * 8)},${.55 + r() * .4})`)
      }
      // Where the loaded brush landed.
      c.fillStyle = relief ? '#bbb' : 'rgba(112,22,15,.95)'
      c.beginPath()
      c.ellipse(path[1].x, path[1].y, thick * .6, thick * .48, r() * 3, 0, 7)
      c.fill()
      ends.push([path[48].x, path[48].y - 3])
    }
    left += (across + gap) * unit
  }
  // Too much paint in two places ran before it set.
  ends.sort((a, b) => b[1] - a[1])
  for (const [x, y] of [ends[0], ends[2 % ends.length]]) {
    const long = 12 + r() * 34
    c.strokeStyle = c.fillStyle = relief ? '#999' : 'rgba(112,24,16,.85)'
    c.lineWidth = 2 + r() * 1.5
    c.beginPath()
    c.moveTo(x, y)
    c.quadraticCurveTo(x + (r() - .5) * 4, y + long * .5, x + (r() - .5) * 3, y + long)
    c.stroke()
    c.beginPath()
    c.ellipse(x, y + long, 2.2, 3.2, 0, 0, 7)
    c.fill()
  }
  if (relief) return
  // Twenty years: dirt on the paint, faded patches, pits in the plaster and flakes come away.
  c.globalCompositeOperation = 'source-atop'
  for (let i = 0; i < 90; i++) {
    c.fillStyle = r() < .65 ? `rgba(46,28,12,${.08 + r() * .2})` : `rgba(196,150,122,${.08 + r() * .18})`
    c.beginPath()
    c.ellipse(r() * wide, r() * high, 4 + r() * 26, 3 + r() * 14, r() * 3, 0, 7)
    c.fill()
  }
  c.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 2600; i++) {
    c.fillStyle = `rgba(0,0,0,${.25 + r() * .65})`
    c.beginPath()
    c.arc(r() * wide, r() * high, .4 + r() * r() * 1.9, 0, 7)
    c.fill()
  }
  for (let i = 0; i < 46; i++) {
    const x = r() * wide, y = r() * high, size = 2 + r() * r() * 11
    c.fillStyle = 'rgba(0,0,0,.95)'
    c.beginPath()
    for (let k = 0; k < 9; k++) {
      const a = k / 9 * Math.PI * 2, far = size * (.35 + r() * .8)
      c.lineTo(x + Math.cos(a) * far * 1.4, y + Math.sin(a) * far)
    }
    c.fill()
  }
  c.globalCompositeOperation = 'source-over'
}

const made = new Map<string, T.MeshStandardMaterial>()

/** 'text' (digits, '/' and 'F') as a sheet .56 m wide and .35 m high facing +z, to lie just clear of a wall. */
export function brushedNumber(text: string, seed: number) {
  const key = text + ' ' + seed
  let material = made.get(key)
  if (!material) {
    const relief = canvasMap(wide, high, c => brush(c, text, seed, true))
    relief.colorSpace = T.NoColorSpace
    made.set(key, material = new T.MeshStandardMaterial({ map: canvasMap(wide, high, c => brush(c, text, seed, false)), bumpMap: relief, bumpScale: .7,
      transparent: true, depthWrite: false, roughness: .42, polygonOffset: true, polygonOffsetFactor: -3 }))
  }
  return new T.Mesh(new T.PlaneGeometry(.56, .35), material)
}
