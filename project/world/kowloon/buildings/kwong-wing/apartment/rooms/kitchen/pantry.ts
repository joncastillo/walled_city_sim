import { plumBowls } from './plum-ware'
import { tiffin, vacuumFlask } from './pantry-stack'
import { riceBowls } from './crockery'
import * as T from 'three'
import { box, random, rod } from '../../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import { soft, turned } from '../../../../../../../components/household/fittings'

const labels = new Map<number, T.Material>()
function label(style: number) {
  if (labels.has(style)) return labels.get(style)!
  const colour = ['#9d3921', '#26454c', '#32614c'][style]
  const map = canvasMap(384, 112, c => {
    const r = random(70 + style)
    c.fillStyle = '#e1cd95'
    c.fillRect(0, 0, 384, 112)
    c.fillStyle = colour
    for (const y of [4, 11, 98, 105]) c.fillRect(0, y, 384, 3)
    for (const x of [0, 192, 384]) {
      c.fillStyle = colour
      c.beginPath()
      c.ellipse(x, 56, 59, 37, 0, 0, 2 * Math.PI)
      c.fill()
      c.fillStyle = '#efdeaf'
      c.textAlign = 'center'
      c.font = 'bold 34px serif'
      c.fillText(['\u8c49\u6cb9', '\u8336\u8449', '\u98df\u9e7d'][style], x, 68)
      c.fillStyle = colour
      for (let i = 0; i < 9; i++) c.fillRect(x + 70, 24 + 8 * i, 25 + 26 * r(), 3)
    }
    for (let i = 0; i < 400; i++) {
      c.fillStyle = i % 2 ? '#42261530' : '#fffbcd40'
      c.fillRect(r() * 384, r() * 112, r() * 5, r() * 3)
    }
  })
  const finish = new T.MeshLambertMaterial({ map })
  labels.set(style, finish)
  return finish
}

function crock(g: T.Group, x: number, y: number, z: number, style: number, height: number) {
  const radius = style ? .052 : .038
  const top = style ? .041 : .014
  const neck = style ? height - .022 : height - .067
  const colour = ['#3e2d1f', '#647c70', '#bcb79f'][style]
  turned(g, 'Glazed jar', [x, y, z], [
    [0, 0], [radius - .006, 0], [radius, .008], [radius, neck - .015],
    [top, neck], [top, height], [0, height],
  ], colour)
  turned(g, 'Printed label', [x, y + .017, z], [[radius + .0005, 0], [radius + .0005, neck - .043]], label(style))
  rod(g, [x, y + height, z], [x, y + height + .015, z], top + .004, style === 1 ? '#413729' : '#8e3622', 18)
}

export function pantry(g: T.Group, x: number, y: number, z: number, width: number, seed: number, wood: T.Material, bay: number) {
  const r = random(seed)
  soft(g, 'Timber shelf', [x + width / 2, y + .0125, z + .12], [width, .025, .24], .004, wood)
  for (const dx of [.045, width - .045]) {
    for (const offset of [.022, .085])
      rod(g, [x + dx, y - offset, z + .018], [x + dx, y - offset, z + .022], .005, '#948069', 6)
    box(g, [x + dx, y - .055, z + .009], [.022, .11, .018], '#524a43')
    rod(g, [x + dx, y - .106, z + .015], [x + dx, y, z + .175], .008, '#5a5047', 6)
  }
  let hasPot = false
  for (let i = 0; i < Math.floor(width / .15); i++) {
    const at = x + .083 + i * .15, mid = z + .093 + r() * .066
    const kind = Math.floor(r() * 7)
    if (kind === 6 && i !== 0) {
      if (width < 1.2 && i % 2 === 0)
        vacuumFlask(g, at, y + .025, z + .112, seed % 2 ? '#a44936' : '#35756a')
      continue
    }
    if (kind < 3) crock(g, at, y + .025, mid, kind, (kind ? .117 : .19) + r() * .065)
    else if (kind === 5) {
      const cup = y + .025
      if (hasPot) {
        for (let j = 0; j < 8; j++) r() // keep later shelf placements stable
        tiffin(g, at, cup, mid, 2 + i % 2)
        continue
      }
      hasPot = true
      turned(g, 'Bamboo chopstick pot', [at, cup, mid], [
        [0, 0], [.045, 0], [.05, .116], [.046, .116], [.041, .009], [0, .009],
      ], '#905e3a')
      for (let j = 0; j < 8; j++) {
        const dx = (j % 4 - 1.5) * .014, dz = j < 4 ? -.012 : .012
        rod(g, [at + dx, cup + .009, mid + dz], [at + dx * 1.8, cup + .215 + .03 * r(), mid + dz * 1.9],
          .004, j % 2 ? '#5b3827' : '#c69861', 6)
      }
    } else {
      const count = 1 + Math.floor(r() * 3)
      const bowls = bay === 2 ? plumBowls : riceBowls
      bowls(g, at, y + .025, mid, count, (i + seed) % 3)
    }
  }
}
