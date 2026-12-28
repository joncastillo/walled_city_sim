import { rightBurner } from './right-burner'
import * as T from 'three'
import { tier } from '../../../../../../../../engine/quality'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import { random, rod } from '../../../../../../../../engine/objects'
import { metal, soft, turned } from '../../../../../../../components/household/fittings'

let warning: T.Material
export function stencil() {
  if (warning) return warning
  const map = canvasMap(320, 184, c => {
    const r = random(41)
    c.fillStyle = '#e1cb93'
    c.fillRect(0, 0, 320, 184)
    c.strokeStyle = '#873223'
    c.lineWidth = 6
    c.strokeRect(6, 6, 308, 172)
    c.textAlign = 'center'
    c.fillStyle = '#873223'
    c.font = 'bold 58px serif'
    c.fillText('\u77f3\u6cb9\u6c23', 160, 70)
    c.fillRect(20, 80, 280, 4)
    c.font = 'bold 34px sans-serif'
    c.fillText('L.P.G.   12 kg', 160, 120)
    c.font = 'bold 24px serif'
    c.fillText('\u6613\u71c3   \u56b4\u7981\u7159\u706b', 160, 155)
    for (let i = 0; i < 2200; i++) {
      c.fillStyle = i % 2 ? '#7122113d' : '#63190016'
      c.fillRect(r() * 320, r() * 184, 1 + r() ** 5 * 14, 1 + 3 * r())
    }
  })
  return warning = new T.MeshLambertMaterial({ map })
}

export function gasMark(g: T.Group, x: number, y: number, z: number) {
  // Match the facets and angular origin of the bottle to keep the paper flush.
  const low = tier === 'low'
  const arc = Math.PI / (low ? 5 : 4)
  const band = new T.Mesh(new T.CylinderGeometry(.1586, .1586, .137, low ? 2 : 6, 1, true, -arc, 2 * arc), stencil())
  band.name = 'LPG safety label'
  band.position.set(x, y + .355, z)
  g.add(band)
  const iron = metal('#47443c')
  turned(g, 'Reinforced foot ring', [x, y, z], [
    [.129, 0], [.134, 0], [.134, .023], [.13, .031], [.127, .031],
  ], iron, 24)
  turned(g, 'Regulator', [x, y + .55, z], [
    [.029, .007], [.047, .014], [.047, .028], [.033, .032], [.03, .047], [.029, .047],
  ], metal('#978568'), 16)
}

export function stoveTrim(g: T.Group, x: number, y: number, z: number, detailedRight = false) {
  const iron = metal('#272a26'), tin = metal('#8b867a')
  soft(g, 'Stove fascia', [x + .4, y + .031, z + .42], [.606, .05, .004], .002, iron)
  for (const side of [-1, 1]) {
    const cx = x + .4 + side * .16
    rod(g, [cx, y + .03, z + .422], [cx, y + .03, z + .425], .024, tin, 20)
    if (detailedRight && side === 1) {
      rightBurner(g, cx, y + .06, z + .25)
      continue
    }
    turned(g, 'Drip tray', [cx, y + .06, z + .25], [
      [.099, 0], [.13, 0], [.134, .006], [.131, .007], [.126, .003], [.1, .003],
    ], tin, 24)
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
      const lug = soft(g, 'Cast grate', [cx + .076 * dx, y + .073, z + .25 + .076 * dz],
        [.059, .019, .009], .003, iron)
      lug.rotation.y = -dx * dz * Math.PI / 4
    }
  }
  for (let i = -2; i <= 2; i++)
    soft(g, 'Air slot', [x + .4 + .022 * i, y + .031, z + .423], [.009, .027, .002], .001, '#161512')
}

// The cylinder paint wears through around the pressed shoulders and weld.
// The lathe UVs run from the foot (bottom) towards the regulator (top).
let paint: T.Material
export function cylinderPaint() {
  if (paint) return paint
  const map = canvasMap(384, 256, c => {
    const r = random(358)
    const sheen = c.createLinearGradient(0, 0, 384, 0)
    const tones = ['#973c2c','#b95543','#923123','#863423','#b0422d','#923627','#973c2c']
    tones.forEach((tone, i) => sheen.addColorStop(i / 6, tone))
    c.fillStyle = sheen
    c.fillRect(0, 0, 384, 256)
    for (let i = 0; i < 560; i++) {
      const u = 384 * r(), v = [75,103,110,120,137,144][i % 6] + (r() - .5) * 9
      for (let j = 0; j < 7; j++) {
        c.fillStyle = j % 3 === 0 ? '#f1b49343' : '#352b205c'
        c.fillRect(u + r() * 4, v + r() * 1.6, r() * 1.9, r() * .51)
      }
    }
  })
  return paint = new T.MeshPhongMaterial({ map, specular: '#483531', shininess: 21 })
}
