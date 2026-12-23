import { about } from '../../../../../engine/tag'
import * as T from 'three'
import { box, glow, rod } from '../../../../../engine/objects'
import { wallFinish } from '../../../../../materials/wall-finish'
import { aged } from '../../../../../materials/oxidation'
import { canvasMap } from '../../../../../materials/surfaces'

export function dentalWindow(g: T.Group, x: number, z: number) {
  const frame = '#607976'
  const enamel = '#dfdfc8'
  about(g, 'road-dentist-backroom', () => { backroom(g, x, z + .81) })
  about(g, 'road-dentist-cabinet', () => { cabinet(g, x + .48, z + .34, enamel) })
  about(g, 'road-dentist-door', () => { box(g, [x - .82, 1.16, z + .11], [.91, 2.32, .06], frame)
  box(g, [x - .82, 1.51, z + .072], [.8, 1.45, .018], '#9cb7a9')
  rod(g, [x - .48, .91, z + .043], [x - .48, 1.22, z + .043], .017, enamel) })
  about(g, 'road-dentist-window', () => { for (const offset of [-.33, .48, 1.29])
    box(g, [x + offset, 1.23, z + .04], [.042, 2.46, .063], frame)
  for (const y of [.86, 1.18, 1.51, 2.09, 2.39])
    box(g, [x + .48, y, z + .24], [1.61, .033, .39], frame) })
  about(g, 'road-dentist-tube', () => { box(g, [x + .48, 2.344, z + .31], [1.53, .052, .085], glow('#dffff7', 2)) })
  const glass = new T.Mesh(new T.PlaneGeometry(1.62, 1.52),
    new T.MeshBasicMaterial({ color: '#c4e7e5', transparent: true, opacity: .14, depthWrite: false }))
  glass.rotation.y = Math.PI
  glass.position.set(x + .48, 1.635, z + .029)
  g.add(glass)
  about(g, 'road-dentures', () => { for (const y of [.878, 1.198, 1.528]) {
    for (const dx of [-.133, .208, .738, 1.085]) {
      const cx = x + dx
      box(g, [cx, y + .027, z + .22], [.177, .054, .139], enamel)
      for (const s of [-1, 1])
        box(g, [cx, y + .087 + .034 * s, z + .203], [.144, .029, .108], '#c98176')
      for (let j = -4; j <= 4; j++)
        box(g, [cx + j * .015, y + .087, z + .134 + j*j*.0021],
          [.014, .041, .034], '#fff6d8').rotation.y = -.21 * j
    }
  } })
}

// The wall behind the window: a tiled dado, distempered plaster, the dentist's papers and a shelf of bottles.
function backroom(g: T.Group, x: number, z: number) {
  box(g, [x, 1.24, z], [2.63, 2.45, .06], wallFinish('paint', 57, '#a9bcae'))
  const face = z - .03
  box(g, [x, .72, face - .006], [2.6, 1.34, .012], wallFinish('ceramic', 58, '#d8d9c8'))
  box(g, [x, 1.405, face - .012], [2.586, .035, .024], '#4f6c64')
  const hung = (map: T.Texture, at: [number, number], size: [number, number]) => {
    box(g, [x + at[0], at[1], face - .01], [size[0] + .035, size[1] + .035, .02], '#4a3020')
    const sheet = new T.Mesh(new T.PlaneGeometry(...size), new T.MeshLambertMaterial({ map }))
    sheet.position.set(x + at[0], at[1], face - .022)
    sheet.rotation.y = Math.PI
    g.add(sheet)
  }
  const serif = 'px "Noto Serif CJK TC", "Microsoft JhengHei", serif'
  hung(canvasMap(256, 320, c => {
    c.fillStyle = '#e4dcc0'
    c.fillRect(0, 0, 256, 320)
    c.fillStyle = '#20303a'
    c.font = 'bold 30' + serif
    c.textAlign = 'center'
    c.fillText('\u7259\u9f52\u69cb\u9020', 128, 38)
    // A molar cut down the middle: enamel, dentine, pulp and two roots in the gum.
    const tooth = (s: number, fill: string) => {
      c.save()
      c.translate(128, 165)
      c.scale(s, s)
      c.beginPath()
      c.moveTo(-70, -55)
      c.bezierCurveTo(-55, -95, -20, -60, 0, -68)
      c.bezierCurveTo(20, -60, 55, -95, 70, -55)
      c.bezierCurveTo(85, -5, 45, 30, 45, 55)
      c.bezierCurveTo(50, 130, 20, 135, 0, 45)
      c.bezierCurveTo(-20, 135, -50, 130, -45, 55)
      c.bezierCurveTo(-45, 30, -85, -5, -70, -55)
      c.fillStyle = fill
      c.fill()
      c.restore()
    }
    c.fillStyle = '#c06a62'
    c.fillRect(30, 190, 196, 100)
    tooth(1, '#fbf6e6')
    tooth(.76, '#e2c47c')
    tooth(.42, '#b6423c')
    c.strokeStyle = '#20303a'
    c.fillStyle = '#20303a'
    c.font = '18' + serif
    for (const [name, y, to] of [['\u7409\u746f\u8cea', 90, 82], ['\u9f52\u9ad3', 160, 128], ['\u7259\u9f66', 236, 60]] as const) {
      c.beginPath()
      c.moveTo(to, y + (y < 100 ? 18 : 0))
      c.lineTo(34, y - 6)
      c.stroke()
      c.fillText(name, 34, y - 12)
    }
  }), [.82, 1.82], [.4, .5])
  hung(canvasMap(384, 272, c => {
    c.fillStyle = '#ebe2c4'
    c.fillRect(0, 0, 384, 272)
    c.strokeStyle = '#9b7a32'
    c.lineWidth = 9
    c.strokeRect(14, 14, 356, 244)
    c.fillStyle = '#2b1a10'
    c.textAlign = 'center'
    c.font = 'bold 46' + serif
    c.fillText('\u7562 \u696d \u8b49 \u66f8', 192, 76)
    for (let y = 108; y < 205; y += 22) c.fillRect(56, y, 272 - (y > 190 ? 110 : 0), 4)
    c.fillStyle = '#a32a1c'
    c.fillRect(262, 188, 50, 50)
  }), [.12, 1.86], [.42, .3])
  box(g, [x + .48, 1.35, face - .08], [1.3, .03, .15], '#5a4634')
  for (const [i, dx] of [-.55, -.42, -.3, -.1, .16, .3, .46, .58].entries()) {
    const high = .08 + (i * 37 % 9) * .012, at = x + .48 + dx
    rod(g, [at, 1.365, face - .085], [at, 1.365 + high, face - .085], .032, ['#6d3b1c', '#c9d4cc', '#356058'][i % 3], 12)
    rod(g, [at, 1.365 + high, face - .085], [at, 1.39 + high, face - .085], .014, '#e6e2d2', 10)
  }
}

// An enamelled steel cabinet on a kick plinth: two sliding leaves below a drawer row, with chromed pulls.
function cabinet(g: T.Group, x: number, z: number, enamel: string) {
  const front = z - .32, chrome = aged('#a9aaa2'), shade = '#c7c8b4'
  box(g, [x, .475, z], [1.63, .77, .64], enamel)
  box(g, [x, .045, z + .02], [1.57, .09, .58], '#3c4a47')
  box(g, [x, .874, z], [1.63, .028, .64], chrome)
  for (const s of [-1, 1]) {
    const at = x + s * .405
    // Drawer front, then the door with a raised rim and a sunk panel.
    box(g, [at, .762, front - .008], [.775, .15, .016], enamel)
    rod(g, [at - .09, .762, front - .034], [at + .09, .762, front - .034], .009, chrome, 10)
    for (const d of [-.08, .08]) rod(g, [at + d, .762, front - .016], [at + d, .762, front - .034], .006, chrome, 8)
    box(g, [at, .385, front - .004], [.775, .565, .008], shade)
    for (const u of [-1, 1]) box(g, [at + u * .36, .385, front - .013], [.055, .571, .016], enamel)
    for (const v of [-1, 1]) box(g, [at, .385 + v * .255, front - .013], [.662, .055, .014], enamel)
    box(g, [at, .385, front - .012], [.56, .36, .008], enamel)
    rod(g, [x + s * .075, .33, front - .033], [x + s * .075, .47, front - .033], .009, chrome, 10)
    for (const v of [.34, .46]) rod(g, [x + s * .075, v, front - .016], [x + s * .075, v, front - .033], .006, chrome, 8)
    rod(g, [at + s * .25, .66, front - .012], [at + s * .25, .66, front - .022], .013, '#8d8f86', 12)
  }
}
