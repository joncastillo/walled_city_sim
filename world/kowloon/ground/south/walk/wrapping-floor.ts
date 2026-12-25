import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { wad } from '../../../../../components/props/ground'
import { wornMosaic } from '../../../../../components/props/ground/worn-mosaic'
import { fallenPetals } from '../../../../../components/props/ground/petals'
import { map } from './lane-goods-kit'

// The floor before the wrapping table, after public/references/city2.jpg: black wet grime worn through to white mosaic,
// with flower parts and paper scraps. The photo looks east along the south wall. Everything is flat enough to walk on.
// Street frame: x east, z south. Where each thing lies against the stools and table follows the photo; sizes are judged.
export function wrappingFloor() {
  const g = new T.Group(), mid = { x: 21.47, z: 7.14 }
  // The broad worn area at the near left, then the two smaller breaks to its right.
  const floor = wornMosaic(1.94, 1.42, [
    [-.56, -.31, .31, .25], [-.38, -.42, .17, .13], [-.6, -.1, .12, .11],
    [-.19, .1, .085, .2], [-.23, .27, .095, .1],
    [-.01, .43, .15, .11],
  ], 2607)
  floor.position.set(mid.x, .0022, mid.z)
  g.add(floor)
  g.add(fallenPetals([
    [21.6, 7.55, .1, 16], [21.88, 7.55, .16, 9], [22.04, 7.7, .14, 8], [21.24, 7.62, .075, 34], [21.62, 7.8, .05, 3],
  ], 2611))
  // Crumbs and paper bits under the stools, and a few at the near edge.
  const r = random(2613)
  for (const [x, z, spread, count, big] of [[22.05, 7.5, .15, 16, .011], [21.0, 7.5, .09, 6, .012], [21.7, 7.82, .04, 2, .015]]) {
    for (let i = 0; i < count; i++) {
      const bit = wad(big * (.4 + r() * .6), ['#d9d6c8', '#c4bfae', '#e6e4dc'][i % 3], 2620 + i)
      bit.position.set(x + (r() - .5) * spread * 2, .004, z + (r() - .5) * spread * 1.4)
      bit.rotation.y = r() * 6.3
      bit.scale.y = .5
      g.add(bit)
    }
  }
  // The small blue and white wrapper lying on the tiles at the left.
  const print = map(128, 80, (c, q) => {
    c.fillStyle = '#d9d8cf'; c.fillRect(0, 0, 128, 80)
    c.fillStyle = '#2f5590'; c.fillRect(0, 12, 128, 24); c.fillRect(20, 52, 70, 12)
    c.fillStyle = '#d9d8cf'; for (let x = 10; x < 118; x += 16) c.fillRect(x, 20, 9, 8)
    for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(40,30,18,.3)'; c.fillRect(q() * 128, q() * 80, 2 + q() * 9, 1 + q() * 4) }
  }, 2617)
  const sheet = new T.PlaneGeometry(.046, .029, 8, 5).rotateX(-Math.PI / 2), at = sheet.attributes.position
  for (let i = 0; i < at.count; i++) at.setY(i, .0025 * Math.sin(at.getX(i) * 210) * Math.cos(at.getZ(i) * 260) + Math.abs(at.getX(i)) * .12)
  sheet.computeVertexNormals()
  const wrapper = new T.Mesh(sheet, new T.MeshStandardMaterial({ map: print, roughness: .35, side: T.DoubleSide }))
  wrapper.position.set(21.0, .0068, 6.68)
  wrapper.rotation.y = .5
  g.add(wrapper)
  return g
}
