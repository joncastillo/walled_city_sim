import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random, rod, wire, type XYZ } from '../../../../engine/objects'
import { bambooPole } from '../bamboo-pole'
import { floorMark, joined, oldConcrete, oldTimber, paintedSteel } from './finish'
import { crown, hibiscus, privet } from './foliage'
import { draped, hungTrousers, threadedShirt } from './garments'

// P64: washing on two bamboo poles pushed out from a window, with a shelf of pots below. The wall is at x -.1
// behind the piece; the poles run out along +X and hang their loads in planes that hold X.
export function bambooWash() {
  const g = new T.Group(), r = random(64)
  const iron = paintedSteel('#51564f', 1.8, 61), rust = paintedSteel('#6a4a34', 2.6, 62), wall = -.1
  // Each pole rests in a socket on a bolted plate and hangs a hair low at the far end.
  const poles: [XYZ, XYZ][] = [[[wall, -.006, .09], [1.52, -.012, .1]], [[wall, -.03, -.11], [1.47, -.04, -.12]]]
  for (const [i, [from, to]] of poles.entries()) {
    bambooPole(g, from, to, .018, { seed: 64 + i, lash: [.07] })
    rod(g, [wall, from[1], from[2]], [wall + .09, from[1], from[2]], .028, iron, 14)
    const plate = new T.Mesh(new RoundedBoxGeometry(.012, .11, .09, 1, .003), rust)
    plate.position.set(wall + .006, from[1], from[2])
    g.add(plate)
    for (const dy of [-.038, .038]) for (const dz of [-.03, .03]) rod(g, [wall + .01, from[1] + dy, from[2] + dz], [wall + .022, from[1] + dy, from[2] + dz], .0075, iron, 6)
    // The brace comes down to the pole in a gap between two things hung on it.
    const tie = i ? .29 : .32
    wire(g, [[wall + .02, .26, from[2]], [.14, .12, from[2]], [tie, from[1] + .019, from[2]]], .0035, '#3a362e')
  }
  hungTrousers(g, 'navy', .17, -.008, .095, .26, .58, 2)
  threadedShirt(g, 'stripe', .62, -.009, .095, .34, .52, 3)
  // The bed sheet folded over both poles, dipping between them.
  draped(g, 'sheet', 1.15, .43, [[-.7, .15], [-.2, .128], [-.008, .12], [.011, .096], [.012, .084], [-.04, -.01], [-.016, -.096], [-.018, -.128], [-.04, -.14], [-.5, -.155]], 5, .022)
  draped(g, 'towel', 1.445, .095, [[-.36, .128], [.009, .118], [.01, .082], [-.27, .074]], 7, .008)
  draped(g, 'white', .16, .19, [[-.3, -.085], [-.012, -.096], [-.012, -.134], [-.38, -.146]], 11, .008)
  threadedShirt(g, 'floral', .57, -.034, -.115, .3, .44, 8)
  draped(g, 'khaki', .875, .075, [[-.24, -.092], [-.014, -.098], [-.015, -.134], [-.19, -.14]], 9, .005)
  // Sprung wooden pegs on the flat things: the jaws stand either side of the pole, the coil above the cloth.
  // Each is [x, top of the cloth, the pole's z].
  const peg = oldTimber('#8d7050', 63)
  for (const [x, y, z] of [[.98, .013, .095], [1.32, .012, .095], [1.445, .012, .1], [.1, -.011, -.115], [.22, -.011, -.115], [.875, -.014, -.117]]) {
    for (const d of [-1, 1]) {
      const half = new T.Mesh(new T.BoxGeometry(.009, .062, .007), peg)
      half.position.set(x, y - .006, z + d * .029)
      half.rotation.x = -d * .18
      g.add(half)
    }
    rod(g, [x, y + .016, z - .025], [x, y + .016, z + .025], .0022, iron, 6)
  }
  // What the load and the fittings have left on the wall: a soft shade behind the washing and the shelves, rust
  // washed down from the plates and the feet of the brackets. Each mark lies a little clear of the others.
  const mark = (y: number, z: number, wide: number, high: number, rgb: string, alpha: number, seed: number, out: number) => {
    const stain = floorMark(wide, high, rgb, alpha, seed)
    stain.rotation.set(0, Math.PI / 2, 0)
    stain.position.set(wall + out, y, z)
    g.add(stain)
  }
  // The trousers hang lower and closer to the wall than the small white cloth.
  mark(-.29, .12, .29, .85, '18,18,14', .17, 641, .002)
  mark(-.18, -.115, .25, .57, '18,18,14', .12, 647, .0026)
  mark(-1.12, .02, .42, .62, '24,22,16', .15, 642, .0032)
  for (const [i, [from]] of poles.entries()) mark(from[1] - .15, from[2], .07, .24, '104,54,22', .42, 643 + i, .0044)
  for (const [i, z] of [-.11, .114].entries()) for (const y of [-1.3, -1.65]) mark(y, z, .05, .2, '98,50,20', .36, 645 + i, .0056)
  // Two slatted iron shelves on brackets, with the pots that live out there, low enough to clear the washing.
  for (const [y, wide] of [[-.98, .66], [-1.33, .58]]) {
    const x0 = wall
    for (let i = 0; i < 5; i++) rod(g, [x0, y, -.11 + i * .056], [x0 + wide, y, -.11 + i * .056], .007, iron, 6)
    for (const x of [x0 + .025, x0 + wide / 2, x0 + wide]) rod(g, [x, y - .009, -.12], [x, y - .009, .124], .009, iron, 6)
    for (const z of [-.11, .114]) {
      rod(g, [x0, y - .2, z], [x0 + wide * .7, y - .012, z], .009, rust, 6)
      rod(g, [x0, y + .1, z], [x0 + wide, y + .1, z], .006, iron, 6)
      rod(g, [x0 + wide, y, z], [x0 + wide, y + .105, z], .007, iron, 6)
      rod(g, [x0 + .008, y - .22, z], [x0 + .008, y + .12, z], .01, rust, 6)
    }
  }
  const clay = oldConcrete('#9a5a3c', 64), soil = oldConcrete('#43342a', 65), glaze = paintedSteel('#3f5a50', .4, 66), enamel = paintedSteel('#d3d0c4', 1.2, 67)
  const vessel = (x: number, y: number, z: number, radius: number, high: number, material: T.Material, filled = true) => {
    const pot = new T.Mesh(new T.LatheGeometry([[0, 0], [radius * .68, 0], [radius * .92, high * .86], [radius * 1.04, high * .87], [radius * 1.04, high], [radius * .9, high], [radius * .84, high * .8]]
      .map(([px, py]) => new T.Vector2(px, py)), 22), material)
    pot.position.set(x, y, z)
    g.add(pot)
    const top = new T.Mesh(new T.CircleGeometry(radius * .86, 18).rotateX(-Math.PI / 2), filled ? soil : material)
    top.position.set(x, y + high * (filled ? .84 : .5), z)
    g.add(top)
  }
  const bark = oldTimber('#5a4632', 68)
  for (const [i, [x, radius, high]] of [[.03, .075, .13], [.21, .062, .11], [.38, .08, .14]].entries()) {
    const y = -.973
    vessel(x, y, (r() - .5) * .04, radius, high, i === 1 ? glaze : clay)
    crown(g, i === 1 ? privet : hibiscus, bark, [x, y + high * .8, 0], [x + (r() - .5) * .02, y + high + .07 + r() * .04, 0], radius, .065 + r() * .02, 16, 660 + i)
  }
  vessel(.06, -1.323, 0, .09, .09, enamel, false)
  vessel(.25, -1.323, .01, .07, .15, glaze, false)
  vessel(.41, -1.323, -.01, .062, .1, clay)
  crown(g, privet, bark, [.41, -1.24, -.01], [.42, -1.16, 0], .07, .06, 14, 670)
  return joined(g)
}
