// The Kent cabinet, stocked row by row as P15 shows it: packs under cellophane two deep, cartons on the top shelf,
// behind a glazed front with its price tickets on the shelf lips.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { art } from './art'
import { T, box, place, random } from './kit'
import { cabinetEnamel, cabinetWear } from './tobacco-cabinet'
import { cabinetFront } from './tobacco-cabinet-front'
import { packFinish, cartonEndOn } from './tobacco-packs'

// Pack art names for each shelf of the cabinet, top to bottom. null leaves a gap or an unreadable brand.
const rows: (string | null)[][] = [
  [null, null, null, null, null, null, null, 'kent-lights', 'kent-lights', 'salem', null],
  [null, null, 'winston-gold', 'winston-gold', 'winston', 'kent', 'kent', 'kent', 'marlboro', 'marlboro', 'marlboro'],
  ['capstan', 'capstan', 'lucky', 'benson', 'benson', 'benson', 'benson', 'winston-gold', 'benson', 'benson', 'benson'],
  ['kent', 'kent', 'kent-lights', 'kent-lights', null, 'marlboro-lights', 'winston', 'winston', 'salem', 'salem', 'salem'],
  ['capstan', 'capstan', 'lucky', 'capstan', 'benson', 'marlboro', 'marlboro', 'winston', 'winston', 'marlboro', 'winston-gold'],
  ['benson', 'benson', 'kent', 'kent', 'marlboro', 'marlboro', 'marlboro', 'marlboro-lights', 'marlboro-lights', 'benson', 'benson'],
]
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
  const cartons = [['Winston', '#9e2b22', '#e6dfca'], ['555', '#28466e', '#d9c27a'], ['Salem', '#2f6a5a', '#e4e2d4']]
    .map(([name, body, ink]) => cartonEndOn(name, body, ink))
  // Shelves lined with paper gone brown, so the floor of each bay does not read as a hole.
  const lining = new T.MeshStandardMaterial({ color: '#8c7f62', roughness: .85 })
  for (const [i, row] of rows.entries()) {
    const y = .575 - i * .111
    box(g, [0, y, depth / 2], [width - .04, .006, depth - .02], lining)
    box(g, [0, y, depth - .008], [width - .04, .007, .004], frame)
    for (const [j, name] of row.entries()) {
      const x = (j - 5) * .048 + (r() - .5) * .003
      if (!name) {
        if (i === 0 && j > 6) box(g, [x, y + .045, .09], [.042, .082, .022], '#dfe2e6')
        else if (i === 0 && j < 3) for (let k = 0; k < 4; k++) {
          const carton = new T.Mesh(new T.BoxGeometry(.047, .0172, .085), cartons[(j + (k > 1 ? 1 : 0)) % 3])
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
