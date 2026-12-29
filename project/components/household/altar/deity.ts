// The images in the tabernacle: Tin Hau, the sea goddess whose temple stood in the Walled City's neighbourhood
// tradition, enthroned between her two generals, green Thousand-li Eyes and red Favourable-wind Ears. The choice of
// deity for this room is inferred; the section drawing shows only a gabled shrine.
import * as T from 'three'
import { flat, gilt, lacquer, type Parts, red, type XYZ } from './kit'
import { carvedHead } from './carved-head'

export function tinHau(p: Parts, [x, y, z]: XYZ) {
  // The throne: a carved back with gilt knobs, and arms.
  p.box(lacquer(), [.25, .27, .03], [x, y + .17, z - .07])
  for (const s of [-1, 1]) {
    p.ball(gilt(), [.04, .04, .04], [x + s * .13, y + .31, z - .07], 10)
    p.box(lacquer(), [.03, .03, .13], [x + s * .125, y + .13, z - .01])
    p.bar(lacquer(), [x + s * .125, y, z + .04], [x + s * .125, y + .13, z + .04], .012)
  }
  // Seated robe: wide over the knees, drawn in at the waist, broad at the shoulder.
  p.turned(red(), [[0, 0], [.11, 0], [.098, .05], [.07, .1], [.058, .14], [.072, .19], [.06, .22], [.016, .235]], [x, y, z], 80)
  for (const s of [-1, 1]) p.ball(red(), [.1, .06, .13], [x + s * .045, y + .07, z + .045])
  p.box(gilt(), [.036, .14, .008], [x, y + .11, z + .09])
  p.add(gilt(), new T.TorusGeometry(.064, .007, 8, 28).rotateX(Math.PI / 2), [x, y + .137, z])
  p.add(gilt(), new T.TorusGeometry(.045, .011, 8, 24).rotateX(Math.PI / 2 - .35), [x, y + .217, z + .008])
  for (const s of [-1, 1]) {
    p.cord(red(), [[x + s * .055, y + .2, z], [x + s * .09, y + .14, z + .035], [x + s * .045, y + .15, z + .08]], .024)
    p.add(gilt(), new T.TorusGeometry(.024, .005, 6, 16).rotateY(s * .9), [x + s * .03, y + .15, z + .086])
    p.ball(gilt(), [.035, .016, .03], [x + s * .045, y + .006, z + .105], 8)
  }
  // The court tablet held upright in both hands.
  p.box(flat('#d9cfae', .3), [.024, .1, .009], [x, y + .185, z + .097])
  p.ball(flat('#d8a988', .4), [.048, .026, .03], [x, y + .148, z + .094], 10)
  carvedHead(p, [x, y + .283, z], '#dcae8e', false)
  // Crown: a gold coronet under a flat board with strings of pearls before the face.
  p.turned(gilt(), [[.031, 0], [.037, .012], [.033, .04], [.026, .0425]], [x, y + .313, z], 80)
  p.box(gilt(), [.115, .009, .075], [x, y + .36, z + .006])
  for (let i = -3; i <= 3; i++) {
    const count = Math.abs(i) < 2 ? 2 : 5
    const strand: XYZ = [x + i * .017, y + .3555, z + .038]
    const thread = .00055
    for (let k = 0; k < count; k++) {
      const centre = -.0075 - k * .009
      const bead = flat(k % 2 ? '#c8342a' : '#efe9da', .2)
      const end = k === count - 1 ? 0 : thread
      p.turned(bead, [
        [end, centre - .0035], [.0026, centre - .0023], [.0035, centre],
        [.0026, centre + .0023], [thread, centre + .0035],
      ], strand, 10)
      p.turned(gilt(), [[thread, centre + .0035], [thread, k ? centre + .0055 : 0]], strand, 10)
    }
  }
  for (const s of [-1, 1]) {
    const pendant: XYZ = [x + s * .046, y + .325, z + .02]
    p.turned(red(), [
      [0, -.011], [.006, -.009], [.01, -.005], [.011, 0], [.01, .005], [.007, .008], [.004, .01],
    ], pendant, 16)
    p.turned(gilt(), [[.004, .01], [.004, .0115], [.0014, .013], [.0014, .0305]], pendant, 16)
  }
}

export function general(p: Parts, [x, y, z]: XYZ, skin: string, robe: string, side: number) {
  p.box(lacquer(), [.11, .025, .09], [x, y + .0125, z])
  for (const s of [-1, 1]) p.ball(flat('#1c1410'), [.035, .022, .05], [x + s * .025, y + .033, z + .02], 8)
  p.turned(flat(robe, .6), [[.045, .03], [.052, .05], [.034, .13], [.046, .18], [.013, .2]], [x, y, z], 80)
  p.add(gilt(), new T.TorusGeometry(.037, .006, 8, 24).rotateX(Math.PI / 2), [x, y + .125, z])
  p.add(gilt(), new T.TorusGeometry(.05, .004, 6, 24).rotateX(Math.PI / 2), [x, y + .048, z])
  // One arm raised to shade the eye or cup the ear, the other at the sash.
  p.cord(flat(robe, .6), [[x + side * .034, y + .17, z], [x + side * .078, y + .17, z + .02], [x + side * .04, y + .228, z + .03]], .014)
  p.ball(flat(skin, .4), [.022, .022, .022], [x + side * .038, y + .232, z + .032], 8)
  p.cord(flat(robe, .6), [[x - side * .034, y + .17, z], [x - side * .07, y + .12, z + .025], [x - side * .02, y + .12, z + .045]], .014)
  p.ball(flat(skin, .4), [.022, .022, .022], [x - side * .018, y + .12, z + .046], 8)
  carvedHead(p, [x, y + .232, z], skin, true)
  p.turned(gilt(), [[.009, 0], [.011, .009], [.008, .022], [.003, .03], [0, .031]], [x, y + .266, z], 80)
  // A scarf looped behind the head, as temple generals wear.
  p.cord(red(), [[x - .05, y + .09, z - .02], [x - .06, y + .24, z - .03], [x, y + .31, z - .035], [x + .06, y + .24, z - .03], [x + .05, y + .09, z - .02]], .005)
}
