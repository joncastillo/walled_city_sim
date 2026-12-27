import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random, rod, wire, type XYZ } from '../../../engine/objects'
import { bambooPole } from '../bamboo-pole'
import { joined, oldConcrete, oldTimber, paintedSteel } from './finish'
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
    wire(g, [[wall + .02, .26, from[2]], [.16, .1, from[2]], [.34, from[1] + .017, from[2]]], .0035, '#3a362e')
  }
  hungTrousers(g, 'navy', .13, -.008, .09, 2)
  threadedShirt(g, 'stripe', .41, -.009, .095, .25, .36, 3)
  // The bed sheet folded over both poles.
  draped(g, 'sheet', .87, .48, [[-.7, .14], [-.2, .118], [.02, .095], [.02, .06], [-.018, -.01], [.0, -.085], [-.012, -.135], [-.5, -.155]], 5, .022)
  draped(g, 'towel', 1.23, .17, [[-.36, .128], [.012, .118], [.013, .082], [-.27, .074]], 7, .008)
  threadedShirt(g, 'floral', 1.21, -.036, -.115, .2, .3, 8)
  draped(g, 'khaki', 1.41, .1, [[-.2, .122], [.01, .116], [.012, .084], [-.17, .076]], 9, .006)
  draped(g, 'white', .33, .17, [[-.24, -.085], [-.006, -.098], [-.006, -.134], [-.3, -.146]], 11, .008)
  // Wooden pegs on the flat things.
  const peg = oldTimber('#8d7050', 63)
  for (const [x, y, z] of [[.68, .022, .095], [1.07, .022, .095], [1.17, .016, .1], [1.29, .016, .1], [1.41, .014, .1]]) {
    for (const d of [-1, 1]) {
      const half = new T.Mesh(new T.BoxGeometry(.008, .056, .007), peg)
      half.position.set(x, y - .004, z + d * .014)
      half.rotation.x = -d * .2
      g.add(half)
    }
    rod(g, [x - .006, y + .002, z], [x + .006, y + .002, z], .007, iron, 8)
  }
  // Two slatted iron shelves on brackets, with the pots that live out there.
  for (const [y, wide] of [[-.66, .66], [-.99, .58]]) {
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
    const y = -.653
    vessel(x, y, (r() - .5) * .04, radius, high, i === 1 ? glaze : clay)
    crown(g, i === 1 ? privet : hibiscus, bark, [x, y + high * .8, 0], [x + (r() - .5) * .02, y + high + .07 + r() * .04, 0], radius, .065 + r() * .02, 16, 660 + i)
  }
  vessel(.06, -.983, 0, .09, .09, enamel, false)
  vessel(.25, -.983, .01, .07, .15, glaze, false)
  vessel(.41, -.983, -.01, .062, .1, clay)
  crown(g, privet, bark, [.41, -.9, -.01], [.42, -.82, 0], .07, .06, 14, 670)
  return joined(g)
}
