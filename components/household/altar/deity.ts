// The images in the tabernacle: Tin Hau, the sea goddess whose temple stood in the Walled City's neighbourhood
// tradition, enthroned between her two generals, green Thousand-li Eyes and red Favourable-wind Ears. The choice of
// deity for this room is inferred; the section drawing shows only a gabled shrine.
import * as T from 'three'
import { flat, gilt, lacquer, type Parts, red, type XYZ } from './kit'

function face(p: Parts, [x, y, z]: XYZ, r: number, skin: string) {
  p.ball(flat(skin, .4), [r * 1.75, r * 2.1, r * 1.7], [x, y, z])
  for (const s of [-1, 1]) {
    p.ball(flat('#1a100c', .2), [r * .36, r * .13, r * .16], [x + s * r * .34, y + r * .18, z + r * .81], 8)
    p.cord(flat('#1a100c'), [[x + s * r * .12, y + r * .4, z + r * .84], [x + s * r * .36, y + r * .5, z + r * .82], [x + s * r * .6, y + r * .38, z + r * .7]], r * .035)
    p.ball(flat(skin, .4), [r * .3, r * .7, r * .3], [x + s * r * .88, y, z], 8)
  }
  p.ball(flat(skin, .4), [r * .24, r * .46, r * .34], [x, y - r * .1, z + r * .82], 8)
  p.ball(flat('#8c2c24', .4), [r * .42, r * .15, r * .18], [x, y - r * .47, z + r * .76], 8)
}

export function tinHau(p: Parts, [x, y, z]: XYZ) {
  // The throne: a carved back with gilt knobs, and arms.
  p.box(lacquer(), [.25, .27, .03], [x, y + .17, z - .07])
  for (const s of [-1, 1]) {
    p.ball(gilt(), [.04, .04, .04], [x + s * .13, y + .31, z - .07], 10)
    p.box(lacquer(), [.03, .03, .13], [x + s * .125, y + .13, z - .01])
    p.bar(lacquer(), [x + s * .125, y, z + .04], [x + s * .125, y + .13, z + .04], .012)
  }
  // Seated robe: wide over the knees, drawn in at the waist, broad at the shoulder.
  p.turned(red(), [[0, 0], [.11, 0], [.098, .05], [.07, .1], [.058, .14], [.072, .19], [.06, .22], [.025, .235], [0, .235]], [x, y, z])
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
  face(p, [x, y + .283, z + .004], .036, '#dcae8e')
  p.ball(flat('#140d0a'), [.075, .06, .06], [x, y + .308, z - .012])
  // Crown: a gold coronet under a flat board with strings of pearls before the face.
  p.turned(gilt(), [[.031, 0], [.037, .012], [.033, .04], [0, .047]], [x, y + .313, z])
  p.box(gilt(), [.115, .009, .075], [x, y + .36, z + .006])
  for (let i = -3; i <= 3; i++) {
    const long = Math.abs(i) < 2 ? 2 : 5
    for (let k = 0; k < long; k++) p.ball(flat(k % 2 ? '#c8342a' : '#efe9da', .2), [.007, .007, .007], [x + i * .017, y + .348 - k * .009, z + .043], 6)
  }
  for (const s of [-1, 1]) { p.ball(red(), [.022, .022, .022], [x + s * .046, y + .325, z + .02], 10); p.bar(gilt(), [x + s * .028, y + .33, z], [x + s * .06, y + .35, z], .004) }
}

export function general(p: Parts, [x, y, z]: XYZ, skin: string, robe: string, side: number) {
  p.box(lacquer(), [.11, .025, .09], [x, y + .0125, z])
  for (const s of [-1, 1]) p.ball(flat('#1c1410'), [.035, .022, .05], [x + s * .025, y + .033, z + .02], 8)
  p.turned(flat(robe, .6), [[.045, .03], [.052, .05], [.034, .13], [.046, .18], [.02, .2], [0, .2]], [x, y, z], 20)
  p.add(gilt(), new T.TorusGeometry(.037, .006, 8, 24).rotateX(Math.PI / 2), [x, y + .125, z])
  p.add(gilt(), new T.TorusGeometry(.05, .004, 6, 24).rotateX(Math.PI / 2), [x, y + .048, z])
  // One arm raised to shade the eye or cup the ear, the other at the sash.
  p.cord(flat(robe, .6), [[x + side * .034, y + .17, z], [x + side * .078, y + .17, z + .02], [x + side * .04, y + .228, z + .03]], .014)
  p.ball(flat(skin, .4), [.022, .022, .022], [x + side * .038, y + .232, z + .032], 8)
  p.cord(flat(robe, .6), [[x - side * .034, y + .17, z], [x - side * .07, y + .12, z + .025], [x - side * .02, y + .12, z + .045]], .014)
  p.ball(flat(skin, .4), [.022, .022, .022], [x - side * .018, y + .12, z + .046], 8)
  face(p, [x, y + .232, z], .028, skin)
  p.ball(flat('#140d0a'), [.06, .03, .055], [x, y + .262, z - .006])
  p.ball(gilt(), [.022, .03, .022], [x, y + .282, z], 8)
  // A scarf looped behind the head, as temple generals wear.
  p.cord(red(), [[x - .05, y + .09, z - .02], [x - .06, y + .24, z - .03], [x, y + .31, z - .035], [x + .06, y + .24, z - .03], [x + .05, y + .09, z - .02]], .005)
}
