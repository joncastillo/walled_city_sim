import * as T from 'three'
import { random } from '../../../../engine/objects'
import { ball, block, group, place, soft, tube, turned, type Parts } from '.'
import { labelShape, shade, SHADE } from './finishes'

// A long plank high on a wall, over a window head, loaded with what a small flat has no other room for: biscuit tins,
// a rattan basket, a rolled quilt, a suitcase, basins, a carton, old newspapers, a cloth bundle and a crock. A pail
// and a coil of cord hang below its left end; nothing else reaches under the brackets, so a window stays clear.
// Metres, the wall at z 0 facing +Z, x along it, y from the floor: the plank's top is at 2.27 and the load stays
// under a 2.52 ceiling. 2.08 long and .23 deep.
const top = 2.27
const plank = '#7a5636|wood', edge = '#4a3322|wood', iron = '#4c4a44|tin', zinc = '#8f948e|tin', raffia = '#b99a5e|straw'
const rattan = '#b08a4c|straw', enamel = '#d8d9cf|enamel', blue = '#2f4a72|enamel', leather = '#6b3b2a|enamel', card = '#a8875c|cloth'
const paper = '#c7bd9f|cloth', quilt = '#8c4a46|cloth', check = '#566f86|cloth'
type XYZ = [number, number, number]

export function highRack(seed = 5) {
  const parts: Parts = new Map(), r = random(seed)
  const at = (c: string, s: T.BufferGeometry, x: number, y: number, z: number, turn = 0) => place(parts, c, s, [x, y, z], turn)
  const line = (c: string, points: XYZ[], radius: number) =>
    at(c, new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), false, 'catmullrom', .15), points.length * 8, radius, 5), 0, 0, 0)
  const hoop = (radius: number, thick: number) => new T.TorusGeometry(radius, thick, 6, 24).rotateX(Math.PI / 2)

  // Two boards with a shadow seam between them, a wall cleat and a front edge darkened by handling.
  for (const [z, deep] of [[.057, .11], [.17, .11]]) at(plank, soft(2.08, .028, deep, .004), 0, top - .014, z)
  at(edge, block(2.06, .045, .014), 0, top - .05, .009)
  at(edge, soft(2.084, .012, .008, .003), 0, top - .022, .227)
  // Iron angle brackets, screwed to the wall, unevenly spaced where the plugs would hold.
  for (const x of [-1, -.58, -.11, .44, 1]) {
    at(iron, block(.018, .1, .005), x, top - .078, .019)
    at(iron, block(.018, .005, .19), x, top - .031, .112)
    at(iron, block(.01, .006, .15).rotateX(-.55), x, top - .078, .08)
    for (const y of [top - .05, top - .113]) at(zinc, ball(.01, .01, .008), x, y, .023)
  }
  shade(parts, place, 0, top - .065, 2.1, .07)
  // Just proud of a painted wall face.
  parts.get(SHADE)!.at(-1)!.translate(0, 0, .0035)

  // Two square biscuit tins, the upper one askew, each with a lid lip and a paper label.
  for (const [i, colour] of ['#8c3b2c|enamel', '#56704a|enamel'].entries()) {
    const y = top + i * .09, turn = i ? .16 : -.04, x = -.945 + i * .008
    at(colour, soft(.155, .08, .15, .012).rotateY(turn), x, y + .04, .11)
    at(zinc, soft(.16, .012, .155, .004).rotateY(turn), x, y + .083, .11)
    at('label', labelShape(i, .08, .042).translate(0, 0, .0762).rotateY(turn), x, y + .038, .11)
  }

  // A rattan basket: stakes and woven bands stand proud of its wall, a faded cloth spilling over the rim.
  const bx = -.755
  at(rattan, new T.CylinderGeometry(.088, .068, .12, 20, 1, true), bx, top + .06, .115)
  at(rattan, tube(.07, .012, 20), bx, top + .006, .115)
  for (let i = 0; i < 4; i++) at(raffia, hoop(.071 + i * .0057, .0045), bx, top + .016 + i * .03, .115)
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8, c = Math.cos(a), s = Math.sin(a)
    line(rattan, [[bx + c * .07, top + .004, .115 + s * .07], [bx + c * .091, top + .124, .115 + s * .091]], .004)
  }
  at(rattan, hoop(.09, .008), bx, top + .124, .115)
  at(check, ball(.15, .07, .14), bx, top + .11, .11)
  // Its corner hangs down the front, folded, lying on the weave.
  const tail = new T.BoxGeometry(.085, .085, .005, 10, 8, 1), t = tail.attributes.position
  for (let i = 0; i < t.count; i++) {
    const x = t.getX(i), y = t.getY(i), down = .5 - y / .085, h = .128 - down * (.085 - x * .35)
    t.setXYZ(i, x * (1 - down * .45), h, .187 + h * .17 + Math.sin(x * 150) * .004 * down + t.getZ(i))
  }
  tail.computeVertexNormals()
  at(check, tail, bx + .008, top, .008)

  // A quilt rolled and tied, pinched at the raffia ties, its coil showing at each end.
  const roll = [[0, -.17], [.06, -.17], [.082, -.152], [.087, -.11], [.075, -.092], [.088, -.07], [.09, 0], [.087, .07], [.075, .092], [.086, .115], [.08, .155], [.058, .17], [0, .17]]
  const rx = -.45, ry = top + .082, rz = .115
  at(quilt, new T.LatheGeometry(roll.map(([x, y]) => new T.Vector2(x, y)), 24).scale(.91, 1, 1.05), rx, ry, rz, Math.PI / 2)
  for (const s of [-1, 1]) {
    at(raffia, new T.TorusGeometry(.076, .0045, 6, 28).rotateY(Math.PI / 2).scale(1, .91, 1.05), rx + s * .092, ry, rz)
    for (const [ring, colour] of [[.055, paper], [.036, quilt], [.017, paper]] as const) at(colour, new T.TorusGeometry(ring, .006, 6, 20).rotateY(Math.PI / 2), rx + s * .17, ry, rz)
    line(raffia, [[rx + s * .092, ry, rz + .082], [rx + s * .1, ry - .035, rz + .092], [rx + s * .088, ry - .065, rz + .08]], .0028)
  }

  // A vinyl suitcase lying flat: seam, strap, handle, clasps and worn metal corners.
  const sx = -.09
  at(leather, soft(.35, .115, .2, .02), sx, top + .0575, .112)
  at(edge, block(.352, .005, .202), sx, top + .074, .112)
  for (const x of [-.105, .105]) at(edge, block(.022, .119, .204), sx + x, top + .0585, .112)
  for (const x of [-.07, .07]) at(zinc, block(.026, .028, .008), sx + x, top + .074, .216)
  line(edge, [[sx - .045, top + .062, .212], [sx - .032, top + .045, .232], [sx + .032, top + .045, .232], [sx + .045, top + .062, .212]], .007)
  for (const x of [-.164, .164]) for (const y of [.015, .1]) at(zinc, soft(.026, .028, .012, .004), sx + x, top + y, .208)
  // A folded blanket left on the lid.
  for (let i = 0; i < 3; i++) at(i === 1 ? paper : check, soft(.27 - i * .012, .025, .17, .011), sx + .012 + (r() - .5) * .016, top + .128 + i * .024, .11)

  // Two enamel basins turned over, one on the other, blue at the lips with a black chip.
  const basin = [[.106, 0], [.098, .006], [.09, .012], [.07, .056], [.058, .064], [0, .064]]
  for (const [i, x] of [.205, .212].entries()) {
    at(enamel, new T.LatheGeometry(basin.map(([a, b]) => new T.Vector2(a, b)), 28), x, top + i * .034, .116)
    at(blue, hoop(.103, .005), x, top + .004 + i * .034, .116)
  }
  at('#24201c|enamel', ball(.018, .012, .008), .238, top + .066, .198)

  // A carton, taped, with one flap standing open.
  const turn = -.12, cx = .445
  at(card, soft(.215, .16, .18, .006).rotateY(turn), cx, top + .08, .11)
  at('#8f6f3c|enamel', block(.045, .002, .184).rotateY(turn), cx, top + .161, .11)
  at('#8f6f3c|enamel', block(.045, .06, .002).translate(0, 0, .091).rotateY(turn), cx, top + .131, .11)
  at(card, block(.09, .005, .17).translate(.045, 0, 0).rotateZ(.5).translate(-.108, 0, 0).rotateY(turn), cx, top + .161, .11)
  at('label', labelShape(2, .085, .05).translate(0, 0, .0915).rotateY(turn), cx, top + .065, .11)

  // Newspapers saved for the scrap man, their edges uneven, tied crosswise.
  const nx = .68
  for (let i = 0; i < 11; i++) at(i % 4 ? paper : '#a99d80|cloth', block(.16 + r() * .012, .0095, .165 + r() * .012).rotateY((r() - .5) * .07), nx + (r() - .5) * .006, top + .005 + i * .0105, .112)
  line(raffia, [[nx, top + .002, .2], [nx, top + .118, .198], [nx, top + .12, .11], [nx, top + .118, .025]], .0025)
  line(raffia, [[nx - .088, top + .002, .12], [nx - .087, top + .118, .12], [nx, top + .121, .12], [nx + .087, top + .118, .12], [nx + .088, top + .002, .12]], .0025)
  for (const s of [-1, 1]) line(raffia, [[nx, top + .122, .12], [nx + s * .022, top + .14, .132], [nx + s * .008, top + .123, .15]], .0022)

  // Clothes for another season knotted into a cloth: a sagging belly, pleats drawn up to two ears.
  const bundle = new T.SphereGeometry(.085, 28, 18), p = bundle.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), up = Math.max(0, y / .085)
    const k = (1 + Math.sin(Math.atan2(x, z) * 9) * .08 * up) * (1 - .4 * up ** 2)
    p.setXYZ(i, x * k, Math.max(-.052, y * .85), z * k)
  }
  bundle.computeVertexNormals()
  at(check, bundle, .86, top + .052, .11)
  at(check, ball(.038, .032, .038), .86, top + .128, .11)
  for (const s of [-1, 1]) at(check, new T.ConeGeometry(.022, .052, 10).scale(1, 1, .4), .86 + s * .028, top + .147, .11, -s * .9)

  // A glazed crock, its mouth covered with paper and tied down.
  at('#6a4428|enamel', turned(.055, .15), .985, top, .11)
  at(paper, new T.CylinderGeometry(.043, .049, .024, 18), .985, top + .153, .11)
  at(raffia, hoop(.046, .003), .985, top + .147, .11)

  // Under the left end: a tin pail hooked to the plank by its bail.
  const px = -.84, pz = .1
  line(iron, [[px, top - .028, pz], [px, top - .05, pz + .006], [px, top - .064, pz]], .003)
  line(zinc, [[px - .057, top - .12, pz], [px - .036, top - .074, pz], [px, top - .06, pz], [px + .036, top - .074, pz], [px + .057, top - .12, pz]], .0025)
  at(zinc, new T.CylinderGeometry(.06, .048, .1, 22, 1, true), px, top - .165, pz)
  at(zinc, tube(.049, .006, 22), px, top - .213, pz)
  for (const [y, radius] of [[-.116, .06], [-.19, .052]]) at(zinc, hoop(radius, .004), px, top + y, pz)
  // And a coil of cord over a nail, its loops not quite together.
  const kx = -.7
  at(iron, block(.008, .008, .05), kx, top - .09, .03)
  for (let i = 0; i < 5; i++) at(raffia, new T.TorusGeometry(.06 - i * .002, .0042, 5, 28).scale(.8, 1.12, 1), kx + (r() - .5) * .012, top - .158 + (r() - .5) * .008, .022 + i * .006)
  at(edge, soft(.026, .016, .04, .004), kx, top - .095, .034)

  return group(parts, .16)
}
