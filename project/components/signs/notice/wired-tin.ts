import * as T from 'three'
import { wire } from '../../../../engine/objects'

export const tieInset = .022

// Keep the front at 5.2 mm, behind the shadow of the loose paper.
export function wiredTin(o: T.Group, width: number, height: number, map: T.Texture) {
  const a = width / 2, b = height / 2
  const sheet = new T.Shape()
  sheet.moveTo(-a + .006, b)
  sheet.lineTo(a - .009, b)
  sheet.lineTo(a, b - .004)
  sheet.lineTo(a, -b + .012)
  sheet.lineTo(a - .004, -b + .005)
  sheet.lineTo(a - .013, -b)
  // Shallow bites in the damp lower edge.
  sheet.lineTo(.085, -b)
  sheet.lineTo(.076, -b + .002)
  sheet.lineTo(.07, -b + .001)
  sheet.lineTo(.065, -b + .0025)
  sheet.lineTo(.048, -b)
  sheet.lineTo(-a + .009, -b)
  sheet.lineTo(-a, -b + .01)
  sheet.lineTo(-a, b - .007)
  sheet.closePath()

  const tie = new T.MeshStandardMaterial({ color: '#84705a', metalness: .48, roughness: .58 })
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const x = sx * (a - tieInset), y = sy * (b - tieInset)
    const hole = new T.Path()
    hole.absarc(x, y, .0043, 0, Math.PI * 2, false)
    sheet.holes.push(hole)
    // Rise through the bore, then clear the side before turning back to the grille.
    wire(o, [
      [x, y, -.004], [x, y, .0055], [x + sx * .004, y + sy * .002, .01],
      [x + sx * .023, y + sy * .014, .009], [x + sx * .03, y + sy * .02, .007],
      [x + sx * .036, y + sy * .03, -.004],
    ], .0016, tie)
  }

  const rim = .00045
  const metal = new T.ExtrudeGeometry(sheet, {
    depth: .0052 - 2 * rim, bevelThickness: rim, bevelSize: rim, bevelSegments: 1, curveSegments: 7,
  })
  metal.translate(0, 0, rim)
  const { position, uv } = metal.attributes
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, .5 + position.getX(i) / width, .5 + position.getY(i) / height)
  }
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  const finish = new T.MeshStandardMaterial({
    map, roughness: .69, metalness: .18, bumpMap: map, bumpScale: .0012,
  })
  o.add(new T.Mesh(metal, finish))
}
