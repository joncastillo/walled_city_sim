import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

// The HONEY carton of P36: cream card, the name on a brown panel, oranges in leaf round it and on the lid.
// upright runs the name down the face, as on the packing table; otherwise it runs across.
function orange(c: CanvasRenderingContext2D, x: number, y: number, s: number) {
  const shade = c.createRadialGradient(x - s * .3, y - s * .3, s * .1, x, y, s)
  shade.addColorStop(0, '#f4a63a'); shade.addColorStop(1, '#b8520e')
  c.fillStyle = shade; c.beginPath(); c.arc(x, y, s, 0, 7); c.fill()
  c.fillStyle = '#3f6a26'
  for (const turn of [-.7, .5]) { c.beginPath(); c.ellipse(x + s * .7 * Math.sin(turn), y - s * 1.05, s * .5, s * .2, turn, 0, 7); c.fill() }
}

type Face = 'front' | 'back' | 'end' | 'lid'
function panel(face: Face, wide: number, high: number, upright: boolean) {
  const W = 512, H = Math.round(W * high / wide), seed = ['front', 'back', 'end', 'lid'].indexOf(face) + 64
  const map = canvasMap(W, H, c => {
    const r = random(seed), k = Math.min(W, H) / 280
    c.fillStyle = face === 'front' || face === 'back' ? '#e4dabd' : '#cbbd98'
    c.fillRect(0, 0, W, H)
    if (face === 'front') {
      const long = (upright ? H : W) * .9, broad = (upright ? W * .34 : H * .4)
      c.save(); c.translate(W / 2, H / 2); c.rotate((upright ? Math.PI / 2 : 0) - .02)
      c.fillStyle = '#5a3212'; c.fillRect(-long / 2, -broad / 2, long, broad)
      c.strokeStyle = '#d8b25a'; c.lineWidth = 5; c.strokeRect(-long / 2 + 8, -broad / 2 + 8, long - 16, broad - 16)
      c.fillStyle = '#f2d98a'; c.textAlign = 'center'; c.textBaseline = 'middle'
      c.font = `900 ${Math.round(broad * .68)}px Georgia, serif`; c.fillText('HONEY', 0, 4, long - 36)
      c.restore()
      for (const [x, y, s] of upright ? [[.17, .2, 46], [.15, .76, 56], [.27, .9, 32], [.83, .84, 46], [.82, .14, 30]] : [[.1, .33, 34], [.16, .68, 44], [.09, .84, 24], [.9, .74, 30]]) orange(c, x * W, y * H, s * k)
      c.fillStyle = '#8c2416'; c.textAlign = 'center'; c.font = `bold ${Math.round(30 * k)}px "KaiTi",serif`
      const word = '\u{9999}\u{6a59}\u{871c}\u{7cd6}'
      if (upright) [...word].forEach((ch, i) => c.fillText(ch, W * .83, H * .28 + i * 34 * k))
      else c.fillText(word, W * .53, H * .17)
      c.font = `bold ${Math.round(16 * k)}px Arial`; c.fillText('PURE BEE PRODUCT  12 x 1 LB', W / 2, H - 8 * k, W * .6)
    } else if (face === 'lid') {
      c.fillStyle = '#7a3416'; c.fillRect(W * .04, H * .08, W * .55, H * .2)
      orange(c, W * .76, H * .5, H * .3)
      // Paper tape down the join, lifting at one end.
      c.fillStyle = 'rgba(150,112,60,.75)'; c.fillRect(0, H * .46, W, H * .1)
    } else {
      orange(c, W * .5, H * .5, 62 * k)
      if (face === 'back') orange(c, W * .37, H * .66, 38 * k)
    }
    // Creased edges, scuffs and the grime of handling.
    c.strokeStyle = '#9a8a66'; c.lineWidth = 6; c.strokeRect(4, 4, W - 8, H - 8)
    for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(110,80,40,${r() * .11})`; c.beginPath(); c.ellipse(r() * W, H - r() ** 2 * H, 2 + r() * 24, 2 + r() * 10, r() * 3, 0, 7); c.fill() }
    for (let i = 0; i < 40; i++) { c.strokeStyle = 'rgba(250,244,226,.3)'; c.lineWidth = 1; const x = r() * W, y = r() * H; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 40, y + (r() - .5) * 10); c.stroke() }
  })
  return new T.MeshStandardMaterial({ map, roughness: .75 })
}

// Centred on the origin, the printed front facing +Z.
export function honeyCarton(wide: number, high: number, deep: number, upright = false) {
  const end = panel('end', deep, high, upright), lid = panel('lid', wide, deep, upright)
  const carton = new T.Mesh(new T.BoxGeometry(wide, high, deep),
    [end, end, lid, end, panel('front', wide, high, upright), panel('back', wide, high, upright)])
  carton.castShadow = carton.receiveShadow = true
  return carton
}
