import { drainedBasin } from './sink-drain'
import { cylinderPaint, gasMark, stoveTrim } from './stove-trim'
import { coldFeed, handwheel, nozzle, rolledBasin } from '../../../../../../../components/plumbing/wash-fittings/index'
import { plateRack } from './crockery'
import * as T from 'three'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import { box, rod, random } from '../../../../../../../../engine/objects'
import { aged } from '../../../../../../../materials/oxidation'
import { bend, metal, soft, turned } from '../../../../../../../components/household/fittings'

export function hob(g: T.Group, x: number, y: number, z: number, kettle?: T.Group) {
  stoveTrim(g, x, y, z)
  const iron = metal('#393831'), steel = metal('#737773'), grip = '#282723'
  soft(g, 'Twin gas stove', [x + .4, y + .03, z + .25], [.64, .06, .34], .012, aged('#475353'))
  for (const dx of [.24, .56]) {
    const cx = x + dx
    turned(g, 'Burner', [cx, y + .06, z + .25], [
      [.05, 0], [.1, 0], [.1, .009], [.077, .012], [.077, .025], [.065, .025], [.05, 0],
    ], iron, 16)
    rod(g, [cx, y + .03, z + .42], [cx, y + .03, z + .447], .023, grip, 14)
    box(g, [cx, y + .034, z + .45], [.005, .028, .006], '#f0dbab')
  }
  const wok = x + .24, at = y + .085, mid = z + .25
  turned(g, 'Seasoned wok', [wok, at, mid], [
    [0, 0], [.077, 0], [.11, .027], [.135, .058], [.146, .083], [.145, .087],
    [.14, .085], [.132, .061], [.107, .031], [.074, .005], [0, .005],
  ], metal('#262622'), 28)
  for (const side of [-1, 1]) bend(g, 'Wok grip', [
    [wok + side * .134, at + .074, mid - .045], [wok + side * .176, at + .093, mid - .032],
    [wok + side * .176, at + .093, mid + .032], [wok + side * .134, at + .074, mid + .045],
  ], .009, iron)
  const k = x + .56
  if (kettle) {
    // Study 7 analogue. Seat the foot ring on the right burner.
    kettle.position.set(k, at, mid)
    g.add(kettle)
    return
  }
  turned(g, 'Aluminium kettle', [k, at, mid], [
    [0, 0], [.079, 0], [.094, .013], [.1, .064], [.094, .101], [.071, .126],
    [.054, .133], [.054, .14], [0, .14],
  ], steel, 24)
  turned(g, 'Kettle crimp', [k, at, mid], [
    [.098, .056], [.102, .059], [.102, .065], [.098, .068],
  ], metal('#625d51'), 24)
  for (const side of [-1, 1]) {
    const pivot = k + side * .083
    rod(g, [pivot, at + .11, mid - .015], [pivot, at + .11, mid + .015], .014, iron, 14)
    rod(g, [pivot, at + .11, mid + .015], [pivot, at + .11, mid + .018], .007, steel, 10)
  }
  turned(g, 'Kettle lid and knob', [k, at + .14, mid], [
    [0, 0], [.06, 0], [.058, .006], [.018, .013], [.018, .028], [0, .028],
  ], iron, 16)
  bend(g, 'Bakelite handle', [
    [k - .08, at + .11, mid], [k - .068, at + .193, mid], [k, at + .212, mid],
    [k + .068, at + .193, mid], [k + .08, at + .11, mid],
  ], .011, grip)
  const spout = turned(g, 'Kettle spout', [k + .081, at + .057, mid + .03],
    [[.028, 0], [.018, .09], [.021, .096], [.015, .096], [.013, .09], [.023, 0]], steel, 12)
  spout.rotation.z = -.79
  const outlet = turned(g, 'Spout opening', [k + .081, at + .057, mid + .03],
    [[.014, .089], [0, .089]], '#262522', 12)
  outlet.rotation.z = spout.rotation.z
}

export function sinkUnit(g: T.Group, x: number, y: number, z: number, bay: number) {
  plateRack(g, x - .292, y, z, bay)
  coldFeed(g, x, y, z)
  if (bay === 0) sinkCurtain(g, x, y, z)
  else if (bay === 1) nestedBowl(g, x - .27, y - .8, z)
  const steel = metal('#888c86')
  if (bay === 0) drainedBasin(g, x, y + .004, z)
  else rolledBasin(g, x, y + .004, z, true, bay)
  const at = z - .202, brass = metal('#997736')
  turned(g, 'Pillar tap', [x, y, at], [
    [0, 0], [.033, 0], [.031, .01], [.019, .018], [.016, .024], [.016, .102],
    [.022, .111], [.022, .132], [.012, .142], [.008, .172], [0, .172],
  ], brass, 16)
  handwheel(g, x, y + .174, at, bay)
  bend(g, 'Sink spout', [
    [x, y + .123, at + .016], [x, y + .123, at + .054], [x, y + .165, at + .123],
    [x, y + .165, at + .17], [x, y + .143, at + .18], [x, y + .13, at + .18],
  ], .012, brass)
  nozzle(g, x, y + .112, at + .18)
  for (const depth of bay === 0 ? [.25] : [.14, .25]) {
    rod(g, [x, y - depth, z], [x, y - depth - .023, z], .029, steel, 12)
  }
  bend(g, 'Sink trap', [
    [x, y - .141, z], [x, y - .32, z], [x, y - .345, z - .052],
    [x, y - .275, z - .11], [x, y - .275, z - .25],
  ], .022, '#6a6c5d')
  soft(g, 'Draining board', [x - .292, y + .005, z], [.224, .01, .34], .005, steel)
  for (let i = -3; i <= 3; i++) {
    const at = z + .043 * i
    rod(g, [x - .385, y + .01, at], [x - .2, y + .01, at], .004, steel, 8)
  }
}

export function gasCylinder(g: T.Group, x: number, y: number, z: number) {
  gasMark(g, x, y, z)
  const red = cylinderPaint(), iron = metal('#615a4e')
  turned(g, 'Gas bottle', [x, y, z], [
    [.115, 0], [.129, 0], [.129, .03], [.119, .03], [.148, .053], [.158, .086],
    [.158, .433], [.154, .474], [.139, .505], [.094, .537], [.031, .55], [0, .55],
  ], red, 24)
  turned(g, 'Cylinder seam', [x, y + .26, z], [[.158, 0], [.162, .003], [.162, .01], [.158, .013]], iron, 24)
  rod(g, [x, y + .55, z], [x, y + .62, z], .029, iron, 10)
  for (const side of [-1, 1]) {
    const dx = x + .08 * side
    bend(g, 'Bottle guard', [
      [dx, y + .522, z - .055], [dx, y + .61, z - .045],
      [dx, y + .61, z + .045], [dx, y + .522, z + .055],
    ], .009, red)
  }
}

// The steel deck bridges the square countertop opening. Its circular cutout
// fits just inside the return of the pressed bowl.
export function sinkDeck(g: T.Group, x: number, y: number, z: number) {
  const deck = new T.Shape()
  deck.moveTo(-.176, -.18)
  deck.lineTo(.176, -.18)
  deck.lineTo(.176, .18)
  deck.lineTo(-.176, .18)
  deck.closePath()
  const hole = new T.Path()
  hole.absarc(0, 0, .147, 0, Math.PI * 2, true)
  deck.holes.push(hole)
  const rim = new T.Mesh(new T.ExtrudeGeometry(deck, { depth: .004, bevelEnabled: false, curveSegments: 24 }), metal('#888c86'))
  rim.rotation.x = -Math.PI / 2
  rim.position.set(x, y, z)
  rim.name = 'Steel inset'
  g.add(rim)
}

// 1A's short homemade curtain hangs between the two sink supports. The folds
// clear both the outer rim of the washing bowl and the face of the counter.
function sinkCurtain(g: T.Group, x: number, y: number, z: number) {
  const cx = x - .1425, top = y - .112, rail = z + .194
  rod(g, [cx - .337, top, rail], [cx + .337, top, rail], .008, metal('#686256'))
  // Roll the header around the 8 mm pole and tuck its free edge behind the drop.
  const wrap = 14, rows = 24
  const fabric = new T.PlaneGeometry(1, 1, 80, wrap + rows)
  const { position, uv } = fabric.attributes
  const colors = new Float32Array(position.count * 3)
  const tint = new T.Color()
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i), row = Math.round((1 - uv.getY(i)) * (wrap + rows))
    const left = .326 - .45 * u
    if (row < wrap) {
      const angle = (row - wrap) * Math.PI / 8
      const radius = .009 + .0006 * Math.sin(61 * u) ** 2
      position.setXYZ(i, left, -radius * Math.sin(angle), radius * Math.cos(angle))
      uv.setY(i, 1 - .085 * row / wrap)
      tint.setScalar(.83)
    } else {
      const v = (row - wrap) / rows
      const phase = 49 * u + .9 * Math.sin(12 * u) + v * Math.sin(17 * u)
      const fold = Math.sin(phase) + .26 * Math.cos(2 * phase + v)
      const gather = Math.min(1, v * 5)
      const depth = (.009 + .0006 * Math.sin(61 * u) ** 2) * (1 - gather) + .014 * fold * gather
      const drop = .56 - .026 * u * u + .005 * Math.sin(17 * u) - .003 * fold
      position.setXYZ(i, left + .028 * u * v, -drop * v, depth)
      uv.setY(i, .915 * (1 - v))
      tint.setScalar(.83 + .13 * gather * fold)
    }
    tint.toArray(colors, i * 3)
  }
  fabric.setAttribute('color', new T.BufferAttribute(colors, 3))
  fabric.computeVertexNormals()
  // A checked panel with a stitched hem, gathered onto the pole.
  const map = canvasMap(256, 288, c => {
    const r = random(385)
    c.fillStyle = '#51736a'
    c.fillRect(0, 0, 256, 288)
    for (let i = 0; i < 288; i += 32) {
      for (const [offset, width] of [[0, 7], [10, 2]]) {
        c.fillStyle = '#ecd7a852'
        c.fillRect(i + offset, 0, width, 288)
        c.fillRect(0, i + offset, 256, width)
      }
    }
    c.fillStyle = '#e0c38b'
    for (const [at, h] of [[8, 2], [249, 2], [254, 9], [266, 2]]) c.fillRect(0, at, 256, h)
    for (let i = 0; i < 15000; i++) {
      c.fillStyle = i % 2 ? '#32201237' : '#fff4d329'
      c.fillRect(r() * 256, r() * 288, 1, 2)
    }
    // Uneven fading along the pulled edge and wash marks above the hem.
    for (let i = 0; i < 256; i++) {
      c.fillStyle = '#3b2b1e32'
      const stain = 7 + 3 * Math.sin(i / 15) + 4 * r()
      c.fillRect(i, 288 - stain, 1, stain)
    }
    for (let i = 0; i < 288; i++) {
      c.fillStyle = '#e3c39538'
      c.fillRect(249 - 3 * r(), i, 10, 1)
    }
    c.fillStyle = '#f1deb899'
    for (const seam of [27, 282]) {
      for (let i = 0; i < 256; i += 5) c.fillRect(i, seam + r(), 3, 1)
    }
    for (let i = 0; i < 288; i += 5) c.fillRect(252, i, 1, 3)
  })
  const cloth = new T.Mesh(fabric, new T.MeshStandardMaterial({
    map, bumpMap: map, bumpScale: .00035, roughness: .94, vertexColors: true, side: T.DoubleSide,
  }))
  cloth.position.set(cx, top, rail)
  cloth.name = 'Gathered sink curtain'
  g.add(cloth)
}

// Grand panoramas 1 and 5 show storage stacked under work surfaces. Nest
// the smaller bowl on the flat floor of the enamel bowl 8 mm above the slab.
function nestedBowl(g: T.Group, x: number, y: number, z: number) {
  turned(g, 'Nested washing bowl', [x, y + .008, z], [
    [0, 0], [.102, 0], [.117, .018], [.147, .154], [.157, .162], [.157, .172],
    [.148, .172], [.142, .157], [.108, .021], [.1, .009], [0, .009],
  ], '#a6543c', 20)
  turned(g, 'Rolled enamel edge', [x, y + .008, z], [
    [.156, .161], [.16, .164], [.16, .172], [.157, .174], [.147, .174], [.146, .17],
  ], '#3b5857', 20)
}
