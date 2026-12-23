// Pasted bills for the 7 / F clinic on the lane, the stair landings and beside its door. The wording is composed
// (tools-project/textures/clinic-bills.py, docs-project/research/unlicensed-medicine.md).
import * as T from 'three'
import { about } from '../../../../engine/tag'
import { floorY, inner, lot, stair } from './plan'
import latePeriod from '../../../../components/signs/clinic-bills/late-period.webp'
import overdue from '../../../../components/signs/clinic-bills/overdue.webp'

const paper = (url: string, shade = '#ffffff') => {
  const map = new T.TextureLoader().load(url)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return new T.MeshStandardMaterial({ map, color: shade, alphaTest: .5, roughness: .95 })
}

export function clinicBills(g: T.Group) {
  // The lane's copies are duller: the lane gets little light, and these are not in its baked light.
  const bills = [paper(latePeriod), paper(overdue), paper(latePeriod, '#8a857a'), paper(overdue, '#8a857a')], sheet = new T.PlaneGeometry(.3, .45)
  // Where each is pasted: the point on the wall, the way it faces, which design, and how crooked.
  const paste = (x: number, y: number, z: number, face: number, design: number, tilt: number) => {
    const bill = new T.Mesh(sheet, bills[design])
    bill.position.set(x, y, z)
    bill.rotation.set(0, face, tilt, 'YXZ')
    g.add(bill)
  }
  const north = 0, south = Math.PI, east = Math.PI / 2
  about(g, 'home-clinic-bill', () => {
    // The lane, by the street door.
    paste(lot.east + .006, 1.55, -2.0, east, 2, .03)
    paste(lot.east + .006, 1.48, .4, east, 3, -.04)
    // The stair: entry landings and half landings, on the north wall.
    for (const [n, x] of [[2, -2.25], [4, -2.05], [6, -2.3]]) paste(x, floorY(n) + 1.5, inner.north + .006, north, n % 4 ? 1 : 0, (n - 4) * .02)
    for (const [n, design] of [[3, 0], [5, 1], [6, 0]]) paste(stair.turn - .55, (floorY(n) + floorY(n + 1)) / 2 + 1.45, inner.north + .006, north, design, .05 - n * .015)
    // Beside the clinic's own door on 7 / F.
    paste(-3.45, floorY(7) + 1.48, -.536, south, 0, -.025)
    paste(-3.1, floorY(7) + 1.44, -.536, south, 1, .04)
  })
}
