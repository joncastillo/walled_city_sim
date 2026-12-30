import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'

// Both pieces share a print atlas and a tap target. Layout units are 1/128 of the notice width.
const height = 236
const bill = { x: 102, y: 159, w: 44, h: 34, angle: .21, row: 198 }
type Context = CanvasRenderingContext2D

function fray(c: Context, w: number, h: number, r: () => number) {
  c.save()
  c.globalCompositeOperation = 'destination-out'
  c.fillStyle = '#000'
  for (let side = 0; side < 4; side++) {
    const length = side % 2 ? h : w
    const foot = side === 2
    c.beginPath()
    c.moveTo(0, -1)
    for (let x = 0; x < length; x += .25 + r() * .6) {
      const notch = foot ? Math.max(0, 1 - Math.abs(x / w - .82) * 10) : 0
      c.lineTo(x, .3 + r() ** 3 * (foot ? 1.8 : .65) + notch * w * (.05 + r() * .045))
    }
    c.lineTo(length, 0)
    c.lineTo(length, -1)
    c.fill()
    c.translate(length, 0)
    c.rotate(Math.PI / 2)
  }
  c.restore()
}

// Water wicks in from the torn foot, leaving a darker line at the limit of the stain.
function stock(c: Context, w: number, h: number, colour: string, r: () => number) {
  c.fillStyle = colour
  c.fillRect(0, 0, w, h)
  const age = c.createLinearGradient(0, 0, 0, h)
  age.addColorStop(0, '#be954126')
  age.addColorStop(.78, '#a879352f')
  age.addColorStop(1, '#633e1b66')
  c.fillStyle = age
  c.fillRect(0, 0, w, h)
  c.beginPath()
  for (let x = 0; x <= w; x++) {
    const rise = .07 + .04 * Math.sin(x * .11) + .013 * Math.sin(x * .48) + r() * .009
    c.lineTo(x, h * (1 - rise))
  }
  c.lineTo(w, h)
  c.lineTo(0, h)
  c.fillStyle = '#75491d20'
  c.fill()
  c.strokeStyle = '#72432138'
  c.lineWidth = .36
  c.stroke()
}

export function noticeMaterial(s: { paper: string, ink: string, text: string[] }, font: string, seed: number) {
  const canvas = document.createElement('canvas'), r = random(seed)
  canvas.width = 512
  canvas.height = height * 4
  const c = canvas.getContext('2d')!
  c.scale(4, 4)
  stock(c, 128, 192, s.paper, r)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.strokeStyle = c.fillStyle = s.ink
  c.lineWidth = 2.2
  c.strokeRect(5, 5, 118, 182)
  c.lineWidth = .55
  c.strokeRect(8, 8, 112, 176)
  c.lineWidth = 3.4
  c.beginPath()
  c.arc(25, 30, 12, 0, Math.PI * 2)
  c.moveTo(16.5, 21.5)
  c.lineTo(33.5, 38.5)
  c.stroke()
  c.font = '900 37px ' + font
  s.text.forEach((ch, i) => c.fillText(ch, 58, 34 + i * 41))

  // A narrow paste mark and contact shade under the newer slip.
  c.save()
  c.translate(bill.x, bill.y)
  c.rotate(-bill.angle)
  c.shadowBlur = 6
  c.shadowOffsetY = 4
  c.shadowColor = '#291803aa'
  c.fillStyle = '#86601b55'
  c.fillRect(-bill.w / 2, -bill.h / 2, bill.w, bill.h)
  c.restore()
  fray(c, 128, 192, r)

  c.translate(0, bill.row)
  stock(c, bill.w, bill.h, '#e7c64f', r)
  c.fillStyle = '#32271c'
  c.font = '900 18px ' + font
  c.fillText('\u642c\u5c4b', bill.w / 2, 14)
  c.fillRect(5, 25, bill.w - 10, 1.4)
  fray(c, bill.w, bill.h, r)

  // Broken ink and short pulp fibres, clipped to the two silhouettes.
  c.resetTransform()
  c.globalCompositeOperation = 'source-atop'
  for (let i = 0; i < 32000; i++) {
    c.fillStyle = r() < .52 ? '#fff3d337' : '#5f391622'
    c.fillRect(r() * canvas.width, r() * canvas.height, 1 + r() ** 3 * 5, .6 + r())
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.MeshLambertMaterial({ map, alphaTest: .5, side: T.DoubleSide })
}

export function noticeShape(width: number, seed: number) {
  const scale = width / 128, phase = random(seed)() * 6
  const base = new T.PlaneGeometry(width, width * 1.5, 20, 30)
  const slip = new T.PlaneGeometry(bill.w * scale, bill.h * scale, 12, 8)
  for (const g of [base, slip]) {
    const { position, uv } = g.attributes
    for (let i = 0; i < position.count; i++) {
      const u = uv.getX(i), v = uv.getY(i)
      const wave = .00023 * (1 + Math.sin(19 * u + 5 * v + phase) * Math.sin(29 * v - 4 * u))
      if (g === base) {
        // Loose lower left, away from the slip. The rest stays below 0.5 mm at the overlap.
        const peel = Math.max(0, 1 - 5 * u - 7 * v)
        position.setZ(i, wave + .0027 * peel ** 2)
        uv.setY(i, 1 - (1 - v) * 192 / height)
      } else {
        const curl = Math.max(0, 3 * u - 2 - 3 * v)
        position.setZ(i, .0008 + wave + .0022 * curl ** 2)
        uv.setXY(i, u * bill.w / 128, 1 - (bill.row + (1 - v) * bill.h) / height)
      }
    }
    g.computeVertexNormals()
  }
  slip.rotateZ(bill.angle)
  slip.translate((bill.x - 64) * scale, (96 - bill.y) * scale, 0)
  return mergeGeometries([base, slip])
}
