// What hangs by the basin: the doctor's white coat on a hanger and a rubber apron on the next peg. Back on z 0.
import * as T from 'three'
import { flat, Parts, type XYZ } from '../../props/parts'
import { dull, lifted, rubber } from './finishes'

// A hanging cloth shaped row by row: rows of [height, left edge, right edge, how far it stands off the wall], with
// folds that deepen toward the hem.
function drape(rows: [number, number, number, number][], folds: number, deep: number, back = .012) {
  const across = 24, points: number[] = [], uv: number[] = [], index: number[] = []
  for (const [r, [y, left, right, out]] of rows.entries()) for (let i = 0; i <= across; i++) {
    const t = i / across, loose = r / (rows.length - 1)
    const fold = Math.sin(t * Math.PI * folds + Math.sin(r * .7) * .6) * deep * loose + Math.sin(t * 17 + r * 1.9) * deep * .18
    // Rounded back toward the wall at both edges, so the thing has a body and throws its own shade.
    const z = back + (out - back) * Math.sin(Math.PI * (.08 + .84 * t)) ** .45 + fold
    points.push(left + (right - left) * t, y + Math.sin(t * 9 + r) * .004, z)
    uv.push(t, 1 - loose)
  }
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < across; i++) {
    const a = r * (across + 1) + i, b = a + 1, c = a + across + 1, d = c + 1
    index.push(a, c, b, b, c, d)
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shape.setIndex(index)
  shape.computeVertexNormals()
  return shape
}

export function coatAndApron() {
  const p = new Parts()
  const white = lifted(flat('#dedbcc', .92), .2), shadow = lifted(flat('#b5b09e', .95), .16), red = lifted(flat('#5a2a20', .42), .2)
  for (const m of [white, shadow, red]) m.side = T.DoubleSide
  const wood = flat('#8a5a34', .5), button = flat('#e8e2cc', .3)
  const x = -.14
  // Peg, wire hook and the bent wooden shoulder of the hanger.
  for (const at of [x, .22]) { p.box(wood, [.05, .07, .016], [at, 1.74, .008]); p.bar(dull(), [at, 1.74, .012], [at, 1.755, .07], .006); p.ball(dull(), [.018, .018, .018], [at, 1.757, .072], 8) }
  p.cord(dull(), [[x, 1.68, .065], [x, 1.73, .072], [x, 1.775, .07], [x + .015, 1.79, .068], [x + .024, 1.768, .068]], .0028)
  p.cord(wood, [[x - .2, 1.615, .05], [x - .09, 1.66, .065], [x, 1.685, .068], [x + .09, 1.66, .065], [x + .2, 1.615, .05]], .011)
  // The coat: shoulders, waist and skirt, open down the front.
  const row = (y: number, half: number, out: number): [number, number, number, number] => [y, x - half, x + half, out]
  p.add(white, drape([row(1.69, .06, .08), row(1.655, .17, .095), row(1.61, .215, .1), row(1.45, .175, .092), row(1.25, .16, .085), row(1.05, .178, .09), row(.82, .196, .092), row(.66, .205, .09)], 5, .014))
  // Sleeves hang from the shoulder points, a crease at the elbow and the cuffs turned.
  for (const s of [-1, 1]) {
    const path: XYZ[] = [[x + s * .18, 1.62, .075], [x + s * .222, 1.48, .085], [x + s * .232, 1.3, .092], [x + s * .222, 1.14, .1], [x + s * .228, 1.02, .096]]
    const curve = new T.CatmullRomCurve3(path.map(v => new T.Vector3(...v))), sleeve = new T.TubeGeometry(curve, 24, .047, 12), at = sleeve.attributes.position, mid = new T.Vector3()
    for (let i = 0; i < at.count; i++) {
      const t = Math.floor(i / 13) / 24
      curve.getPointAt(t, mid)
      const slim = 1.1 - .35 * t + Math.sin(t * 38 + s) * .07 * t
      at.setXYZ(i, mid.x + (at.getX(i) - mid.x) * slim, at.getY(i), mid.z + (at.getZ(i) - mid.z) * slim * .7)
    }
    sleeve.computeVertexNormals()
    p.add(white, sleeve)
    p.add(shadow, new T.TorusGeometry(.031, .006, 6, 18).rotateX(Math.PI / 2).scale(1, 1, .7), [x + s * .228, 1.025, .096])
  }
  // Collar and lapels turned back, the front edge, buttons and two patch pockets with a pen in one.
  for (const s of [-1, 1]) {
    const lapel = new T.Shape([new T.Vector2(0, 0), new T.Vector2(s * .075, .17), new T.Vector2(s * .052, .185), new T.Vector2(s * .078, .215), new T.Vector2(s * .03, .245), new T.Vector2(s * .004, .14)])
    p.add(white, new T.ExtrudeGeometry(lapel, { depth: .006, bevelEnabled: false }), [x, 1.425, .112])
    p.box(shadow, [.104, .12, .008], [x + s * .095, .97, .105], .002)
    p.box(white, [.108, .022, .011], [x + s * .095, 1.035, .106], .003)
  }
  p.box(shadow, [.007, .74, .006], [x + .016, 1.05, .11], .001)
  for (let i = 0; i < 4; i++) p.add(button, new T.CylinderGeometry(.011, .011, .006, 12).rotateX(Math.PI / 2), [x - .006, 1.38 - i * .14, .113])
  p.bar(flat('#20242c', .3), [x + .075, 1.0, .113], [x + .079, 1.11, .113], .006)
  // The apron: a neck loop over the peg, a bib widening to a broad skirt, and its tapes hanging.
  const at = .22, apron = (y: number, half: number, out: number): [number, number, number, number] => [y, at - half, at + half, out]
  p.cord(rubber(), [[at - .075, 1.55, .085], [at - .03, 1.7, .078], [at, 1.762, .072], [at + .03, 1.7, .078], [at + .075, 1.55, .085]], .006)
  p.add(red, drape([apron(1.56, .085, .082), apron(1.36, .09, .08), apron(1.24, .15, .085), apron(1.0, .16, .09), apron(.75, .165, .085), apron(.56, .17, .08)], 4, .018, .02))
  for (const s of [-1, 1]) p.cord(red, [[at + s * .15, 1.24, .09], [at + s * .172, 1.1, .085], [at + s * .165, .86, .092], [at + s * .175, .72, .08]], .0055)
  return p.group()
}

// Rubber gloves are washed and used again: a pair pegged by their cuffs to a short rail to dry. Back on z 0.
export function dryingGloves() {
  const p = new Parts(), y = 1.45, z = .05
  const skin = lifted(flat('#c49a5c', .38), .18), wood = lifted(flat('#a07a4a', .6), .2)
  p.bar(dull(), [-.17, y, z], [.17, y, z], .005)
  for (const x of [-.17, .17]) { p.bar(dull(), [x, y, 0], [x, y, z], .005); p.box(dull(), [.022, .04, .006], [x, y, .003], .001) }
  for (const [x, lean, drop] of [[-.075, .05, 0], [.08, -.08, .025]]) {
    const at = (u: number, v: number, w = 0): XYZ => [x + u + lean * v, y - drop - v, z + .008 + w]
    // The rolled cuff, the wrist narrowing and the flat palm.
    p.bar(skin, at(0, .015), at(0, .1), .033, .027, 14)
    p.add(skin, new T.TorusGeometry(.033, .0035, 6, 18).rotateX(Math.PI / 2), at(0, .016))
    p.ball(skin, [.078, .09, .03], at(0, .125))
    // Four fingers hanging limp, none quite alike, and the thumb.
    for (let i = 0; i < 4; i++) {
      const u = -.027 + i * .018, long = [.062, .08, .085, .066][i]
      p.cord(skin, [at(u, .14), at(u * 1.12, .15 + long * .55, .004), at(u * 1.18 + Math.sin(i * 3 + x * 40) * .006, .15 + long, -.002)], .0085)
      p.ball(skin, [.018, .02, .018], at(u * 1.18 + Math.sin(i * 3 + x * 40) * .006, .15 + long, -.002), 8)
    }
    const side = x < 0 ? 1 : -1
    p.cord(skin, [at(side * .025, .11), at(side * .05, .14, .006), at(side * .056, .185, .004)], .01)
    p.ball(skin, [.021, .022, .021], at(side * .056, .185, .004), 8)
    p.box(wood, [.012, .06, .022], [x, y - .008, z + .006], .003)
    p.add(dull(), new T.TorusGeometry(.008, .0018, 5, 12).rotateY(Math.PI / 2), [x, y - .004, z + .017])
  }
  return p.group()
}
