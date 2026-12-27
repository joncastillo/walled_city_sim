import * as T from 'three'
import { random, rod, type XYZ } from '../../../../../engine/objects'
import { banyan, crown, hibiscus, privet, type Species } from '../../../../components/props/rest-studies/foliage'
import { floorMark, joined, oldConcrete, paintedSteel } from '../../../../components/props/rest-studies/finish'
import { blade, blooms, broadClump, cane, citrus, deadSkirt, rosette, skin } from '../../../../components/props/roof-garden/leaves'
import { bowlPot, brokenPot, clayLid, fired, flowerPot } from '../../../../components/props/roof-garden/pots'
import { barScreen, copingSlab, ragOnStump, rustPost, standingPipe, tie, trellis, whiteSheet } from '../../../../components/props/roof-garden/frames'

// The potted garden along the west parapet of Mei's roof, after the foreground garden of the rooftop photograph
// blue2: the photo's left end lies to the south here and its far side against the parapet. The roof it stood on is
// another one; the arrangement is carried over. x is measured out from the parapet's inner face, z is the roof's.

// What Mei walks round, as [x from, x to, z from, z to] out from the parapet's face: a narrow strip along the wall,
// which leaves the way past it open, and the deeper corner by the pigeon loft.
export const gardenBeds = [[0, .33, -2.82, 2.06], [0, 1.2, -2.82, -1.24]]

const floor = .016
const greensOfVine: [string, string][] = [['#41642a', '#98b060'], ['#5a7a30', '#bccb78'], ['#365424', '#7c9a4e']]

export function roofGarden() {
  const g = new T.Group(), r = random(1989)
  const bark = oldConcrete('#5c4a36', 51)
  const terracotta = fired('#a4553a'), pale = fired('#b07048', .6), dusky = fired('#6e4436', 1.6), tin = paintedSteel('#47645c', 2.6, 74)
  let shadows = 0, litter = 0
  const put = (o: T.Object3D, x: number, z: number, y = floor, yaw = 0) => {
    o.position.set(x, y, z)
    o.rotation.y = yaw
    g.add(o)
    return o
  }
  // Each shadow and fallen leaf lies at its own height, so that no two share a plane.
  const shade = (x: number, z: number, wide: number, deep = wide) => {
    // A soft dark mark: a little wider than the thing, as its edge fades away.
    const s = floorMark(wide * 1.15, deep * 1.15, '8,7,5', .85, 5)
    s.position.set(x, floor + .0015 + shadows++ * .00012, z)
    g.add(s)
  }
  const pot = (x: number, z: number, radius: number, high: number, material: T.Material = terracotta, band?: T.Material) => {
    const made = flowerPot(radius, high, material, 300 + shadows, band)
    put(made.pot, x, z, floor, r() * 6)
    shade(x, z, radius * 2.9)
    return floor + made.soil
  }
  const shrub = (x: number, z: number, from: number, top: number, wide: number, high: number, species: Species, seed: number, twigs = 60) => {
    crown(g, species, bark, [x, from, z], [x, top, z], wide, high, twigs, seed)
  }

  // The pale cement screed that shows between the pots, its front edge ragged, stopping short of the wall drain.
  const edge = new T.Shape([new T.Vector2(.09, -2.8)])
  for (let i = 0; i <= 5; i++) edge.lineTo(1.15 + (r() - .5) * .05, -2.8 + i * .306)
  for (let i = 0; i <= 11; i++) edge.lineTo(.3 + (r() - .5) * .03, -1.24 + i * (3.28 / 11))
  edge.lineTo(.09, 2.04)
  const slab = new T.ExtrudeGeometry(edge, { depth: floor - .0075, bevelEnabled: true, bevelSize: .006, bevelThickness: .002, bevelSegments: 1 })
  slab.rotateX(Math.PI / 2).translate(0, floor - .002, 0)
  g.add(new T.Mesh(slab, oldConcrete('#8d8674', 48)))

  // Where pots have been watered for years: damp and soil washed out over the screed.
  for (const [i, [x, z, w, d]] of [[.62, -1.6, .8, .9], [.55, -2.4, .7, .6], [.2, -.6, .28, 1.2], [.2, .9, .26, 1.1]].entries()) {
    const damp = floorMark(w, d, '52,42,26', .55, 130 + i)
    damp.position.set(x, floor + .0004 + i * .0001, z)
    g.add(damp)
  }

  // The south end of the strip. The white corrugated sheet leans on the coping.
  const lean = .262, sheet = whiteSheet(.52, 1.95)
  sheet.rotation.z = lean
  sheet.position.set(.043 + Math.tan(lean) * 1.058, floor, 1.782)
  g.add(sheet)
  // A coping slab lies slantwise, its upper end on a block.
  const beam = copingSlab(.24, .07, .82, 3)
  beam.position.set(.17, .244, .94)
  beam.rotation.x = -.5
  g.add(beam)
  // A hair above the screed, so that no two faces share its plane.
  put(copingSlab(.22, .35, .16, 4), .176, 1.24, floor + .1756)
  shade(.17, .95, .34, .9)

  // The rusty post and the old pipe, a bar lashed between them.
  put(rustPost(1.5, 11), .27, .48, floor + .0006)
  put(standingPipe(2.05), .07, .5)
  shade(.07, .5, .11)
  rod(g, [.27, .63, .48], [.07, .66, .5], .009, paintedSteel('#6a452e', 3, 71), 8)
  tie(g, [.27, .615, .48], .022, 21)
  tie(g, [.07, .645, .5], .024, 22)
  put(trellis(.5, .96, .2, 7), .285, .17)

  // A dense bush and a shrub with small red flowers behind the ironwork, both near a metre high.
  let soil = pot(.16, 1.42, .075, .15, dusky)
  shrub(.14, 1.42, soil, .62, .11, .2, privet, 701, 50)
  soil = pot(.14, .2, .085, .19, tin)
  shrub(.13, .2, soil, .7, .12, .24, hibiscus, 703, 56)
  blooms(g, [.14, .73, .2], .13, .25, 22, '#c8301f', 704, .018)

  // The red rag over a stump.
  put(ragOnStump(9), .2, -.19, floor + .0007)
  shade(.2, -.19, .22)

  // The citrus bush in its pot, hung with ripe fruit.
  soil = pot(.19, -.42, .1, .19)
  shrub(.19, -.42, soil, .55, .13, .19, privet, 705, 50)
  citrus(g, [[.31, .54, -.4], [.27, .66, -.5], [.22, .72, -.36], [.3, .46, -.32], [.29, .5, -.52], [.14, .73, -.43],
    [.33, .61, -.44], [.2, .45, -.27], [.28, .69, -.34], [.31, .41, -.47]], .026)

  // Orange-red flowers massed against the parapet.
  soil = pot(.16, -.76, .12, .28, pale)
  shrub(.17, -.76, soil, .72, .14, .26, hibiscus, 706, 62)
  blooms(g, [.17, .76, -.76], .15, .27, 40, '#e2561c', 707, .024)

  // The yellow-tan pot with its red mark, and a pink bowl beside it.
  soil = pot(.19, -1.07, .11, .21, fired('#b98f4a', .5, '#a02e22'))
  broadClump(g, [.19, soil, -1.07], .17, 12, 44)

  // Dark, moss-grown and broken pots along the foot of it all, with weeds in them.
  const bowl = bowlPot(.085, pale, 13)
  put(bowl.pot, .72, -2.7)
  shade(.72, -2.7, .2)
  put(brokenPot(.075, .14, terracotta, 12), .56, -2.43, floor, -.5)
  shade(.57, -2.43, .22)
  rosette(g, [.72, floor + bowl.soil + .02, -2.7], .09, 20, 42)

  // The corner bed. The two large terracotta pots stand at its front, one rimmed in green glaze.
  soil = pot(.98, -1.45, .15, .27)
  broadClump(g, [.98, soil, -1.45], .22, 13, 45)
  blooms(g, [.98, soil + .13, -1.45], .14, .07, 12, '#e98aa4', 708, .016)
  soil = pot(.62, -1.36, .12, .25, terracotta, fired('#4c7a5a', .4))
  broadClump(g, [.62, soil, -1.36], .34, 15, 46)
  put(clayLid(.19, fired('#a85f34', .8)), .99, -2.07, floor, .4)
  shade(.99, -2.07, .44)

  // The dead-leaved dracaena: a cane with a brown skirt under a small green head.
  soil = pot(.22, -1.38, .09, .2, dusky)
  cane(g, [[.22, soil, -1.38], [.25, 1.0, -1.37], [.23, 1.6, -1.42], [.27, 1.86, -1.44]], .02, 51)
  deadSkirt(g, [.255, 1.6, -1.415], .34, 30, 52)
  rosette(g, [.27, 1.9, -1.44], .34, 40, 53)

  // The tallest dracaena: several ringed canes from one drum, the highest head some four metres up.
  soil = pot(.46, -1.76, .19, .36, tin)
  cane(g, [[.46, soil, -1.76], [.49, 1.4, -1.8], [.44, 2.6, -1.76], [.50, 3.72, -1.72]], .029, 54)
  cane(g, [[.52, soil, -1.71], [.64, 1.2, -1.6], [.67, 2.2, -1.46], [.64, 3.02, -1.4]], .025, 55)
  cane(g, [[.41, soil, -1.81], [.38, 1.0, -1.9], [.49, 1.7, -1.96], [.56, 2.38, -1.95]], .022, 56)
  cane(g, [[.54, soil, -1.79], [.70, .8, -1.78], [.78, 1.4, -1.72], [.76, 1.78, -1.74]], .016, 57)
  rosette(g, [.5, 3.78, -1.72], .66, 130, 58)
  rosette(g, [.49, 3.56, -1.7], .5, 50, 158)
  rosette(g, [.64, 3.08, -1.4], .54, 96, 59)
  rosette(g, [.56, 2.44, -1.95], .46, 72, 60)
  rosette(g, [.76, 1.83, -1.74], .31, 46, 61)
  deadSkirt(g, [.495, 3.5, -1.72], .42, 18, 62)
  deadSkirt(g, [.645, 2.86, -1.41], .34, 12, 63)

  // The middle rosette on its short cane, and the broad leaves behind and before it.
  soil = pot(.82, -1.72, .11, .2)
  cane(g, [[.82, soil, -1.72], [.84, .45, -1.7], [.83, .62, -1.71]], .024, 64)
  rosette(g, [.83, .66, -1.71], .46, 70, 65)
  soil = pot(.34, -2.08, .12, .23, pale)
  broadClump(g, [.34, soil, -2.08], .46, 17, 47)
  soil = pot(.67, -2.13, .11, .19, dusky)
  broadClump(g, [.67, soil, -2.13], .34, 15, 48)

  // North end: the two-headed dracaena, a low rosette and dry leaves against the iron bars.
  soil = pot(.28, -2.34, .12, .26, dusky)
  cane(g, [[.28, soil, -2.34], [.34, 1.2, -2.27], [.32, 2.0, -2.2], [.35, 2.42, -2.14]], .022, 66)
  cane(g, [[.3, soil, -2.37], [.4, .9, -2.38], [.4, 1.55, -2.4], [.44, 1.82, -2.4]], .018, 67)
  rosette(g, [.35, 2.47, -2.14], .48, 80, 68)
  rosette(g, [.44, 1.87, -2.4], .36, 56, 69)
  deadSkirt(g, [.345, 2.2, -2.16], .36, 14, 70)
  soil = pot(.96, -2.39, .1, .18)
  rosette(g, [.96, soil + .14, -2.39], .25, 34, 71)
  put(barScreen(.5, 2.45), .06, -2.22)
  shade(.09, -2.22, .16, .56)

  // The red-leaved cordyline.
  soil = pot(1.03, -1.74, .095, .17, pale)
  cane(g, [[1.03, soil, -1.74], [1.045, .42, -1.73]], .012, 72)
  const wine: [string, string][] = [['#7d2630', '#c4606a'], ['#5c1f28', '#a04650'], ['#9a3a38', '#d88478'], ['#4e3a2c', '#9a6a58']]
  rosette(g, [1.045, .46, -1.73], .24, 34, 73, wine)

  // Green bushes with pink blossom at the far end.
  soil = pot(.98, -2.66, .11, .22)
  shrub(.98, -2.66, soil, .62, .15, .22, hibiscus, 711, 50)
  blooms(g, [.98, .66, -2.66], .16, .22, 22, '#e47aa0', 712, .02)
  soil = pot(.27, -2.72, .09, .18, dusky)
  shrub(.27, -2.72, soil, .52, .13, .18, banyan, 713, 34)
  blooms(g, [.27, .55, -2.72], .13, .18, 12, '#e89ab2', 714, .017)

  // Bushes crowded in behind the canes, one on an upturned block so that the greenery stands at several heights.
  soil = pot(.17, -1.9, .1, .22, tin)
  shrub(.18, -1.9, soil, .98, .19, .34, banyan, 717, 96)
  put(copingSlab(.17, .16, .17, 6), .46, -2.6, floor + .0808)
  soil = floor + .16
  const perch = flowerPot(.09, .17, pale, 719)
  put(perch.pot, .46, -2.6, soil)
  shrub(.46, -2.6, soil + perch.soil, soil + .42, .17, .24, privet, 720, 64)

  // A creeper rooted by the old pipe: stems wander along the parapet and through the trellis, leaves lying to the wall.
  const vine = paintedSteel('#4d4a2a', .2, 75)
  const runs: XYZ[][] = [
    [[.05, .02, .6], [.045, .5, .44], [.07, .86, .22], [.05, .99, -.05], [.045, .93, -.36], [.04, .99, -.6]],
    [[.05, .02, .6], [.04, .36, .82], [.045, .72, 1.02], [.04, .84, 1.24], [.045, .66, 1.36]],
    [[.045, .5, .44], [.08, .62, .2], [.12, .74, .05], [.06, .9, -.06]],
  ]
  for (const [n, run] of runs.entries()) {
    const curve = new T.CatmullRomCurve3(run.map(p => new T.Vector3(...p)))
    g.add(new T.Mesh(new T.TubeGeometry(curve, 40, .004, 5), vine))
    for (let i = 0; i < 90; i++) {
      const at = curve.getPoint((i + r()) / 90)
      const [tone, rib] = greensOfVine[i % 3]
      // Leaves turn their faces out from the wall, +x.
      blade(g, [at.x + .006 + r() * .025, at.y + (r() - .5) * .08, at.z + (r() - .5) * .09], Math.PI / 2 + (r() - .5) * 1.2,
        .03 + r() * .032, .028 + r() * .022, -1.1 + r() * .9, .3, skin(tone, rib, 95 + (i + n) % 3, .1), .2)
    }
  }

  // One small pot with a young green plant.
  soil = pot(.8, -2.53, .06, .1)
  broadClump(g, [.8, soil, -2.53], .12, 9, 49)

  // Weeds in the cracks, and dead leaves and crumbs of soil on the screed.
  const straw: [string, string][] = [['#667a30', '#b8c070'], ['#8a7a3a', '#c8b878']]
  for (const [i, [x, z]] of [[.27, .6], [.27, 1.08], [.3, -.6], [.28, -.95], [.86, -1.3], [.62, -2.45], [.13, 1.68], [.8, -2.55]].entries())
    rosette(g, [x, floor + .02, z], .05 + r() * .03, 11, 80 + i, straw)
  const fallen: [string, string][] = [['#97742f', '#c8aa66'], ['#6d4c28', '#a07c50'], ['#7d7a34', '#b8b068']]
  for (let i = 0; i < 130; i++) {
    const [tone, rib] = fallen[i % 3], z = -2.7 + r() * 4.65, x = .14 + r() * (z < -1.3 ? .9 : .15)
    blade(g, [x, floor + .0071 + litter++ * .00006, z], r() * 6.3, .035 + r() * .06, .012 + r() * .016, 0, 0, skin(tone, rib, 90 + i % 3, .3), 0)
  }
  const made = joined(g)
  keepOffWall(made)
  made.traverse(o => { o.userData.excludeFromBake = true })
  return made
}

// Leaves that would reach into the parapet press against it instead, each a hair's breadth differently so that
// none lie in one plane. Level with the coping they stop at its lip.
function keepOffWall(g: T.Group) {
  g.traverse(o => {
    if (!(o instanceof T.Mesh) || o.userData.contact) return
    const at = o.geometry.attributes.position
    let moved = false
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i), y = at.getY(i), face = y > .98 && y < 1.08 ? .029 : .009
      if (x >= face) continue
      at.setX(i, face + (face - x) * .03)
      moved = true
    }
    if (moved) o.geometry.computeVertexNormals()
  })
}
