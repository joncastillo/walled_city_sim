// The Kent cabinet, stocked row by row as P15 shows it: packs under cellophane two deep, cartons on the top shelf,
// behind a glazed front with its price tickets on the shelf lips.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { canvasMap } from '../../../../materials/canvas-map'
import { glossy } from '../../../../materials/shop-reflection'
import { art, artMaterial } from './art'
import { T, box, place, random } from './kit'
import { cabinetEnamel, cabinetWear } from './tobacco-cabinet'
import { cabinetFront } from './tobacco-cabinet-front'

// Pack art names for each shelf of the cabinet, top to bottom. null leaves a gap or an unreadable brand.
const rows: (string | null)[][] = [
  [null, null, null, null, null, null, null, 'kent-lights', 'kent-lights', 'salem', null],
  [null, null, 'winston-gold', 'winston-gold', 'winston', 'kent', 'kent', 'kent', 'marlboro', 'marlboro', 'marlboro'],
  ['capstan', 'capstan', 'lucky', 'benson', 'benson', 'benson', 'benson', 'winston-gold', 'benson', 'benson', 'benson'],
  ['kent', 'kent', 'kent-lights', 'kent-lights', null, 'marlboro-lights', 'winston', 'winston', 'salem', 'salem', 'salem'],
  ['capstan', 'capstan', 'lucky', 'capstan', 'benson', 'marlboro', 'marlboro', 'winston', 'winston', 'marlboro', 'winston-gold'],
  ['benson', 'benson', 'kent', 'kent', 'marlboro', 'marlboro', 'marlboro', 'marlboro-lights', 'marlboro-lights', 'benson', 'benson'],
]
// The card of each brand, and the band printed across its lid.
const card: Record<string, [string, string]> = {
  kent: ['#dedbd0', '#27304e'], 'kent-lights': ['#dedbd0', '#9a2a22'], marlboro: ['#a82a20', '#d8d4c8'],
  'marlboro-lights': ['#dcd8cc', '#a8894a'], winston: ['#a5271f', '#dcd6c6'], 'winston-gold': ['#a8864a', '#8e2a20'],
  salem: ['#2f6a5a', '#dcdcd0'], benson: ['#ae8c48', '#3a2c14'], lucky: ['#dcd8cc', '#a02a22'], capstan: ['#dedad0', '#28427a'],
}
const sheet = new Map<string, T.Material[]>()

// Sides, lid, foot, face and back of one brand. The cellophane makes the face glossier than bare card.
function packFinish(name: string) {
  if (!sheet.has(name)) {
    const [body, band] = card[name]
    const lid = canvasMap(64, 32, c => {
      c.fillStyle = body; c.fillRect(0, 0, 64, 32)
      c.fillStyle = band; c.fillRect(8, 8, 48, 14)
      // The gilt tear strip and the folds of the wrapper.
      c.fillStyle = '#c9a44e'; c.fillRect(0, 24, 64, 2.5)
      c.strokeStyle = '#ffffff70'; c.lineWidth = 1.5
      c.beginPath(); c.moveTo(0, 0); c.lineTo(14, 16); c.lineTo(0, 32); c.moveTo(64, 0); c.lineTo(50, 16); c.lineTo(64, 32); c.stroke()
    })
    const side = glossy({ color: body }, .18)
    const top = new T.MeshStandardMaterial({ map: lid, roughness: .26 })
    const face = artMaterial('pack-' + name).clone()
    face.roughness = .27
    sheet.set(name, [side, side, top, side, face, face])
  }
  return sheet.get(name)!
}

// A carton of ten laid end on: its brand down the short face.
function cartonEnd(name: string, body: string, ink: string) {
  const map = canvasMap(128, 64, c => {
    c.fillStyle = body; c.fillRect(0, 0, 128, 64)
    c.fillStyle = ink
    c.fillRect(0, 5, 128, 4); c.fillRect(0, 55, 128, 4)
    c.font = 'bold 30px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText(name, 64, 33, 112)
    const r = random(body.length * 71 + name.length)
    c.fillStyle = '#3c2c1455'
    for (let i = 0; i < 90; i++) c.fillRect(r() * 128, r() * 64, 1 + r() * 3, 1)
  })
  return new T.MeshStandardMaterial({ map, roughness: .4 })
}

export function cigarettes(g: T.Group) {
  const width = .57, height = .87, depth = .15, frame = cabinetEnamel(), r = random(88)
  box(g, [0, height / 2, .008], [width, height, .016], frame)
  for (const side of [-1, 1]) {
    box(g, [side * (width / 2 - .01), height / 2, depth / 2], [.02, height, depth], frame)
    box(g, [side * (width / 2 - .012), height / 2, depth + .001], [.024, height, .008], frame)
  }
  box(g, [0, .012, depth + .001], [width, .02, .008], frame)
  // The floor of the case rests on its ledge.
  for (const y of [.008, height - .18, height - .008]) box(g, [0, y, depth / 2], [width, .016, depth], frame)
  place(g, art('kent-header', width - .05, .17), 0, height - .092, depth + .002)

  const shape = new RoundedBoxGeometry(.045, .082, .022, 1, .0016)
  const cartons = [cartonEnd('Winston', '#9e2b22', '#e6dfca'), cartonEnd('555', '#28466e', '#d9c27a'), cartonEnd('Salem', '#2f6a5a', '#e4e2d4')]
  for (const [i, row] of rows.entries()) {
    const y = .575 - i * .111
    box(g, [0, y, depth / 2], [width - .04, .006, depth - .02], '#3a3a34')
    box(g, [0, y, depth - .008], [width - .04, .007, .004], frame)
    for (const [j, name] of row.entries()) {
      const x = (j - 5) * .048 + (r() - .5) * .003
      if (!name) {
        if (i === 0 && j > 6) box(g, [x, y + .045, .09], [.042, .082, .022], '#dfe2e6')
        else if (i === 0 && j < 3) for (let k = 0; k < 4; k++) {
          const end = cartons[(j + (k > 1 ? 1 : 0)) % 3], side = glossy({ color: ['#9e2b22', '#28466e', '#2f6a5a'][(j + (k > 1 ? 1 : 0)) % 3] }, .15)
          const carton = new T.Mesh(new T.BoxGeometry(.047, .0172, .085), [side, side, side, side, end, side])
          place(g, carton, x + (r() - .5) * .004, y + .012 + k * .018, .09 + (r() - .5) * .008, (r() - .5) * .08)
        }
        continue
      }
      // A second pack stands behind, so the shelf has depth seen from either side.
      place(g, new T.Mesh(shape.clone(), packFinish(name)), x + (r() - .5) * .006, y + .044, .075, (r() - .5) * .2)
      const pack = new T.Mesh(shape.clone(), packFinish(name))
      place(g, pack, x, y + .044, .113 + (r() - .5) * .028, (r() - .5) * .16)
      pack.rotation.z = r() < .12 ? (r() - .5) * .16 : 0
    }
  }
  cabinetFront(g, width, height, depth, rows.length)
  cabinetWear(g, width, height, depth)
}
