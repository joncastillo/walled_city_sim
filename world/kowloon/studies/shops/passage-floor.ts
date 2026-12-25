// The floor at the mouth of the passage, after public/references/city2.jpg: black wet grime worn through to white
// mosaic at the near left, with a wrapper, paper crumbs and flower parts. Places are read off the photograph in the
// packing shop's own frame (x to the right, -z into the bay); sizes are judged. All flat enough to walk on.
import { T, place, random, canvasMap } from './kit'
import { wad } from '../../../../components/props/ground'
import { wornMosaic } from '../../../../components/props/ground/worn-mosaic'
import { fallenPetals } from '../../../../components/props/ground/petals'

export function passageFloor() {
  const g = new T.Group(), mid = { x: -.66, z: -.22 }
  // The sheet stops short of the rush mat behind it. The broad worn area at the left, then the two smaller breaks.
  const floor = wornMosaic(1.62, 1.28, [
    [-.52, -.34, .26, .2], [-.34, -.44, .17, .13], [-.36, -.2, .13, .11],
    [-.02, -.08, .08, .19], [.05, .08, .09, .1],
    [.52, .24, .13, .11],
  ], 2607)
  floor.position.set(mid.x, .0022, mid.z)
  g.add(floor)
  // Pink and white flower parts, thickest under the stools and against the wall.
  g.add(fallenPetals([
    [.34, .02, .11, 18], [.56, .24, .09, 10], [.6, .46, .06, 16], [.62, .62, .04, 3], [.2, .3, .16, 12],
  ], 2611))
  // Crumbs and paper bits.
  const r = random(2613)
  for (const [x, z, spread, count, big] of [[.07, -.33, .15, 16, .011], [-.12, .1, .09, 6, .012], [-.3, -.5, .2, 5, .009]]) {
    for (let i = 0; i < count; i++) {
      const bit = wad(big * (.4 + r() * .6), ['#d9d6c8', '#c4bfae', '#e6e4dc'][i % 3], 2620 + i)
      bit.position.set(x + (r() - .5) * spread * 2, .004, z + (r() - .5) * spread * 1.4)
      bit.rotation.y = r() * 6.3
      bit.scale.y = .5
      g.add(bit)
    }
  }
  // The small blue and white wrapper lying on the tiles at the left.
  const q = random(2617)
  const print = canvasMap(128, 80, c => {
    c.fillStyle = '#d9d8cf'; c.fillRect(0, 0, 128, 80)
    c.fillStyle = '#2f5590'; c.fillRect(0, 12, 128, 24); c.fillRect(20, 52, 70, 12)
    c.fillStyle = '#d9d8cf'; for (let x = 10; x < 118; x += 16) c.fillRect(x, 20, 9, 8)
    for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(40,30,18,.3)'; c.fillRect(q() * 128, q() * 80, 2 + q() * 9, 1 + q() * 4) }
  })
  const sheet = new T.PlaneGeometry(.05, .032, 8, 5).rotateX(-Math.PI / 2), at = sheet.attributes.position
  for (let i = 0; i < at.count; i++) at.setY(i, .0025 * Math.sin(at.getX(i) * 210) * Math.cos(at.getZ(i) * 260) + Math.abs(at.getX(i)) * .12)
  sheet.computeVertexNormals()
  place(g, new T.Mesh(sheet, new T.MeshStandardMaterial({ map: print, roughness: .35, side: T.DoubleSide })), -1.18, .0068, -.76, .5)
  return g
}
